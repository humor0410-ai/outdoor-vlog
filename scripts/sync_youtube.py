#!/usr/bin/env python3
"""
YouTube 自動化管線：RSS 監控 → 下載音訊 → Whisper 轉錄 → LLM 生成內容 → 更新 JSON
用法：
  python3 sync_youtube.py           # 執行一次完整同步
  python3 sync_youtube.py --daemon  # 背景持續監控 (每 30 分鐘)
  python3 sync_youtube.py --video VIDEO_ID  # 處理單一影片
"""

import os
import sys
import json
import time
import argparse
import subprocess
import requests
import xml.etree.ElementTree as ET
from pathlib import Path
from datetime import datetime
from typing import Dict, List, Optional, Any

# ===== 設定區 =====
CHANNEL_ID = "UCtkqZasrT9l5SLgvqBfIooQ"
RSS_URL = f"https://www.youtube.com/feeds/videos.xml?channel_id={CHANNEL_ID}"

PROJECT_ROOT = Path(__file__).parent.parent
DATA_DIR = PROJECT_ROOT / "data"
VIDEOS_JSON = DATA_DIR / "videos.json"
CACHE_DIR = PROJECT_ROOT / ".cache" / "youtube"
AUDIO_DIR = CACHE_DIR / "audio"
TRANSCRIPT_DIR = CACHE_DIR / "transcripts"

WHISPER_MODEL = "base"  # tiny/base/small/medium/large - base 平衡速度/準確度
CHUNK_LENGTH_SEC = 300  # 5 分鐘一段，避免記憶體不足
MAX_VIDEO_DURATION_SEC = 7200  # 2 小時以上跳過 (需人工)

# LLM 提示詞
SYSTEM_PROMPT = """你是親子戶外頻道「OutDoor(Toa)蓁楠不流翰」的內容編輯。
家庭成員：爸爸(1979年生)、媽媽(2000年生)、兒子承翰(2016/1/16, 10歲)、女兒佳蓁(2025/11/12, 1歲)。
頻道定位：雙寶親子戶外，跨齡 9 年，涵蓋露營、親子景點、百岳前哨戰、裝備實測。

請根據逐字稿生成結構化 JSON，欄位如下：
{
  "title": "適合 SEO 的標題 (含地點、年齡、關鍵字)",
  "description": "150-300 字詳細描述，含雙寶互動亮點、爸媽視角實用資訊",
  "chapters": [{"time": "0:00", "title": "章節標題"}, ...],
  "tags": ["地點", "活動類型", "適合年齡", "特色"],
  "gear_mentioned": ["gear_id1", "gear_id2"],  // 從現有 gear.json 比對
  "location": {
    "name": "地點名稱",
    "address": "完整地址",
    "lat": 24.1234,
    "lng": 120.5678,
    "tags": ["標籤1", "標籤2"]
  },
  "series": "camping-diary | weekend-trips | gear-review",
  "highlights": ["亮點1", "亮點2", "亮點3"]
}

輸出只需 JSON，不要多餘文字。"""

# ===== 工具函數 =====
def run_cmd(cmd: List[str], cwd: Path = None, timeout: int = 300) -> subprocess.CompletedProcess:
    """執行指令並回傳結果"""
    print(f"🔧 執行: {' '.join(cmd)}")
    return subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=timeout)

def ensure_dirs():
    """建立必要目錄"""
    for d in [CACHE_DIR, AUDIO_DIR, TRANSCRIPT_DIR]:
        d.mkdir(parents=True, exist_ok=True)

def load_videos_json() -> Dict:
    with open(VIDEOS_JSON, 'r', encoding='utf-8') as f:
        return json.load(f)

def save_videos_json(data: Dict):
    with open(VIDEOS_JSON, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

def load_gear_json() -> List[Dict]:
    gear_path = DATA_DIR / "gear.json"
    with open(gear_path, 'r', encoding='utf-8') as f:
        data = json.load(f)
        return data.get('gear', data)

# ===== 1. RSS 抓取 =====
def fetch_rss_videos() -> List[Dict]:
    """從 YouTube RSS 取得所有影片資訊"""
    resp = requests.get(RSS_URL, timeout=10)
    resp.raise_for_status()
    root = ET.fromstring(resp.content)
    
    ns = {
        'atom': 'http://www.w3.org/2005/Atom',
        'yt': 'http://www.youtube.com/xml/schemas/2015',
        'media': 'http://search.yahoo.com/mrss/'
    }
    
    videos = []
    for entry in root.findall('atom:entry', ns):
        video_id_elem = entry.find('yt:videoId', ns)
        title_elem = entry.find('atom:title', ns)
        published_elem = entry.find('atom:published', ns)
        link_elem = entry.find('atom:link', ns)
        
        if video_id_elem is None or title_elem is None or published_elem is None:
            continue
           
        video_id = video_id_elem.text or ""
        title = title_elem.text or ""
        published = (published_elem.text or "")[:10]  # YYYY-MM-DD
        link = link_elem.get('href', "") if link_elem is not None else ""
        
        # 判斷是否為 Shorts
        is_short = '#Shorts' in title or ('shorts' in link.lower() if link else False)
        
        videos.append({
            'id': video_id,
            'title': title,
            'published': published,
            'url': link,
            'is_short': is_short
        })
    
    return videos

# ===== 2. 下載音訊 =====
def download_audio(video_id: str) -> Optional[Path]:
    """下載影片音訊為 WAV (16kHz mono)"""
    output_path = AUDIO_DIR / f"{video_id}.wav"
    
    if output_path.exists():
        print(f"✅ 音訊已存在: {output_path}")
        return output_path
    
    url = f"https://www.youtube.com/watch?v={video_id}"
    cmd = [
        "yt-dlp",
        "-x", "--audio-format", "wav",
        "--audio-quality", "0",
        "--postprocessor-args", "-ar 16000 -ac 1",
        "-o", str(output_path),
        url
    ]
    
    result = run_cmd(cmd, timeout=600)
    if result.returncode != 0:
        print(f"❌ 下載失敗: {result.stderr}")
        return None
    
    print(f"✅ 下載完成: {output_path}")
    return output_path

# ===== 3. Whisper 轉錄 =====
def transcribe_audio(audio_path: Path) -> Optional[str]:
    """使用 faster-whisper 轉錄音訊"""
    transcript_path = TRANSCRIPT_DIR / f"{audio_path.stem}.txt"
    
    if transcript_path.exists():
        print(f"✅ 逐字稿已存在: {transcript_path}")
        return transcript_path.read_text(encoding='utf-8')
    
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        print("❌ 需安裝 faster_whisper: pip install faster_whisper")
        return None
    
    print(f"🎙️ 載入 Whisper 模型: {WHISPER_MODEL}...")
    model = WhisperModel(WHISPER_MODEL, device="cpu", compute_type="int8")
    
    # 先取得音訊長度
    probe_cmd = ["ffprobe", "-v", "error", "-show_entries", "format=duration", 
                 "-of", "default=noprint_wrappers=1:nokey=1", str(audio_path)]
    duration = float(run_cmd(probe_cmd).stdout.strip())
    print(f"📊 音訊長度: {duration/60:.1f} 分鐘")
    
    if duration > MAX_VIDEO_DURATION_SEC:
        print(f"⚠️ 影片過長 ({duration/60:.0f} 分鐘)，跳過自動處理")
        return None
    
    print(f"🎙️ 開始轉錄...")
    segments, info = model.transcribe(
        str(audio_path),
        beam_size=5,
        vad_filter=True,
        vad_parameters=dict(min_silence_duration_ms=500),
        language="zh"  # 指定中文提升準確度
    )
    
    full_text = " ".join(seg.text for seg in segments).strip()
    
    # 儲存逐字稿
    transcript_path.write_text(full_text, encoding='utf-8')
    print(f"✅ 轉錄完成: {len(full_text)} 字元")
    
    return full_text

# ===== 4. LLM 生成結構化內容 =====
def generate_content_with_llm(transcript: str, video_id: str, title: str) -> Optional[Dict]:
    """呼叫 LLM 生成結構化內容"""
    
    # 準備 gear 清單供 LLM 比對
    gear_list = load_gear_json()
    gear_summary = "\n".join([
        f"- {g['id']}: {g['name']} ({g['category']}) - 關鍵字: {', '.join(g.get('pros',[])[:2])}"
        for g in gear_list
    ])
    
    prompt = f"""{SYSTEM_PROMPT}

=== 現有裝備資料庫 (供比對) ===
{gear_summary}

=== 影片資訊 ===
Video ID: {video_id}
標題: {title}

=== 逐字稿 ===
{transcript[:8000]}  # 限制長度避免 token 爆炸

請輸出 JSON:"""
    
    # 這裡用簡單的方式：寫入暫存檔，由外部 LLM 處理
    # 實際部署時可換成 OpenAI API、Ollama、或本地 LLM
    prompt_file = CACHE_DIR / f"prompt_{video_id}.txt"
    prompt_file.write_text(prompt, encoding='utf-8')
    
    print(f"📝 LLM 提示詞已寫入: {prompt_file}")
    print("⚠️ 請手動將提示詞送入 LLM (ChatGPT/Claude/Ollama)，將回傳 JSON 貼回：")
    print(f"   輸出檔案: {CACHE_DIR}/llm_result_{video_id}.json")
    
    # 等待使用者放入結果檔案
    result_file = CACHE_DIR / f"llm_result_{video_id}.json"
    if result_file.exists():
        try:
            return json.loads(result_file.read_text(encoding='utf-8'))
        except json.JSONDecodeError as e:
            print(f"❌ JSON 解析失敗: {e}")
            return None
    
    return None

# ===== 5. 更新 videos.json =====
def update_video_in_json(video_data: Dict, llm_result: Dict):
    """將生成的內容合併到 videos.json"""
    data = load_videos_json()
    
    # 檢查是否已存在
    existing_idx = next((i for i, v in enumerate(data['videos']) if v['id'] == video_data['id']), None)
    
    # 合併資料
    merged = {**video_data, **llm_result}
    merged['thumbnail'] = f"https://img.youtube.com/vi/{video_data['id']}/maxresdefault.jpg"
    merged['youtubeId'] = video_data['id']
    
    if existing_idx is not None:
        data['videos'][existing_idx] = merged
        print(f"🔄 更新現有影片: {video_data['id']}")
    else:
        data['videos'].insert(0, merged)  # 新影片插在最前
        print(f"➕ 新增影片: {video_data['id']}")
    
    save_videos_json(data)
    print(f"✅ videos.json 已更新")

# ===== 主流程 =====
def process_video(video_id: str, force: bool = False) -> bool:
    """處理單一影片的完整流程"""
    print(f"\n{'='*60}")
    print(f"🎬 處理影片: {video_id}")
    print(f"{'='*60}")
    
    # 取得影片基本資訊
    rss_videos = fetch_rss_videos()
    video_info = next((v for v in rss_videos if v['id'] == video_id), None)
    if not video_info:
        print(f"❌ RSS 中找不到影片: {video_id}")
        return False
    
    if video_info['is_short']:
        print(f"⏭️ 跳過 Shorts: {video_id}")
        return True
    
    # 檢查是否已處理
    data = load_videos_json()
    existing = next((v for v in data['videos'] if v['id'] == video_id), None)
    if existing and not force:
        print(f"✅ 已存在於 JSON，跳過 (用 --force 強制重處理)")
        return True
    
    # 1. 下載音訊
    audio_path = download_audio(video_id)
    if not audio_path:
        return False
    
    # 2. Whisper 轉錄
    transcript = transcribe_audio(audio_path)
    if not transcript:
        return False
    
    # 3. LLM 生成內容
    llm_result = generate_content_with_llm(transcript, video_id, video_info['title'])
    if not llm_result:
        print("⏳ 等待 LLM 結果... 請將結果存入 cache/llm_result_{video_id}.json")
        return False
    
    # 4. 更新 JSON
    video_data = {
        'id': video_id,
        'title': video_info['title'],
        'publishedAt': video_info['published'],
        'duration': 'TBD',  # 可從 ffprobe 取得
        'views': 0,
    }
    update_video_in_json(video_data, llm_result)
    
    return True

def sync_all(force: bool = False):
    """同步所有 RSS 影片"""
    print("🔄 開始完整同步...")
    ensure_dirs()
    
    rss_videos = fetch_rss_videos()
    long_videos = [v for v in rss_videos if not v['is_short']]
    
    print(f"📺 發現 {len(long_videos)} 支長影片")
    
    for video in long_videos:
        process_video(video['id'], force=force)
        time.sleep(2)  # 避免 API 限流
    
    print("\n✅ 同步完成！")
    print("💡 請執行: git add data/videos.json && git commit -m 'sync' && git push")

def daemon_mode(interval_min: int = 30):
    """背景持續監控模式"""
    print(f"👁️ 進入監控模式，每 {interval_min} 分鐘檢查一次...")
    print("按 Ctrl+C 停止")
    
    known_ids = set()
    # 初始化已知 ID
    data = load_videos_json()
    known_ids.update(v['id'] for v in data['videos'])
    
    while True:
        try:
            rss_videos = fetch_rss_videos()
            long_videos = [v for v in rss_videos if not v['is_short']]
            
            for video in long_videos:
                if video['id'] not in known_ids:
                    print(f"🆕 發現新影片: {video['id']} - {video['title']}")
                    if process_video(video['id']):
                        known_ids.add(video['id'])
            
            print(f"⏰ {datetime.now().strftime('%H:%M:%S')} 檢查完成，下次 {interval_min} 分鐘後")
            time.sleep(interval_min * 60)
            
        except KeyboardInterrupt:
            print("\n👋 監控模式結束")
            break
        except Exception as e:
            print(f"❌ 監控錯誤: {e}")
            time.sleep(60)

# ===== CLI =====
def main():
    parser = argparse.ArgumentParser(description="YouTube 自動化同步管線")
    parser.add_argument('--video', help='處理單一影片 ID')
    parser.add_argument('--force', action='store_true', help='強制重新處理')
    parser.add_argument('--daemon', action='store_true', help='背景監控模式')
    parser.add_argument('--interval', type=int, default=30, help='監控間隔(分鐘)')
    parser.add_argument('--setup', action='store_true', help='檢查環境依賴')
    
    args = parser.parse_args()
    
    if args.setup:
        print("🔍 檢查環境依賴...")
        for cmd in ['yt-dlp', 'ffmpeg', 'ffprobe', 'python3']:
            result = run_cmd(['which', cmd])
            status = "✅" if result.returncode == 0 else "❌"
            print(f"  {status} {cmd}")
        try:
            import faster_whisper
            print(f"  ✅ faster_whisper {faster_whisper.__version__}")
        except ImportError:
            print("  ❌ faster_whisper 未安裝 (pip install faster_whisper)")
        return
    
    ensure_dirs()
    
    if args.daemon:
        daemon_mode(args.interval)
    elif args.video:
        process_video(args.video, force=args.force)
    else:
        sync_all(force=args.force)

if __name__ == "__main__":
    main()