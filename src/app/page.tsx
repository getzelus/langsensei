"use client";

import { useState, useRef, useMemo, useEffect } from "react";
import VideoPlayer, { VideoPlayerRef } from "@/components/VideoPlayer";
import YouTubePlayer, { YouTubePlayerRef } from "@/components/YouTubePlayer";
import AIAssistant from "@/components/AIAssistant";
import SubtitleList from "@/components/SubtitleList";
import { loadSubtitles, SubtitleCue } from "@/lib/subtitleParser";
import { Info, Layers, List, MessageCircle, Sparkles, Trash2, X } from "lucide-react";
import Link from "next/link";
import { SavedVideo, getSavedVideos, removeVideo, saveVideo, updateVideoTitle } from "@/lib/videoStore";

export default function Home() {
  const [videoTime, setVideoTime] = useState(0);
  const [showRomaji, setShowRomaji] = useState(true);
  const [showEn, setShowEn] = useState(true);
  const [activeTab, setActiveTab] = useState<"chat" | "transcript">("transcript");
  const [isAutoScroll, setIsAutoScroll] = useState<boolean>(true);
  const [aiQuery, setAiQuery] = useState<string | undefined>(undefined);
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [selectedTimecode, setSelectedTimecode] = useState<number | null>(null);

  // Defer Heavy AI Load
  const [hasOpenedAI, setHasOpenedAI] = useState(false);

  // Media State
  const [youtubeId, setYoutubeId] = useState<string | null>("iN3IdUJhPyY");
  const [youtubeInput, setYoutubeInput] = useState("https://www.youtube.com/watch?v=iN3IdUJhPyY");
  const [showLibrary, setShowLibrary] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [savedVideos, setSavedVideos] = useState<SavedVideo[]>([]);
  const [isLoadingMedia, setIsLoadingMedia] = useState(true);
  const [jpCues, setJpCues] = useState<SubtitleCue[]>([]);
  const [roCues, setRoCues] = useState<SubtitleCue[]>([]);
  const [enCues, setEnCues] = useState<SubtitleCue[]>([]);

  const playerRef = useRef<{ seek: (t: number) => void }>(null);

  useEffect(() => {
    setSavedVideos(getSavedVideos().sort((a, b) => b.addedAt - a.addedAt));
  }, []);

  useEffect(() => {
    const loadLocal = async () => {
      setIsLoadingMedia(true);
      const [jp, ro, en] = await Promise.all([
        loadSubtitles("/juju/Jujutsu Kaisen_S01E06_After Rain.de.subtitles-ja.srt"),
        loadSubtitles("/juju/Jujutsu Kaisen_S01E06_After Rain.de.subtitles-ro.srt"),
        loadSubtitles("/juju/Jujutsu Kaisen_S01E06_After Rain.de.subtitles-en.srt")
      ]);
      setJpCues(jp);
      setRoCues(ro);
      setEnCues(en);
      setIsLoadingMedia(false);
    };

    const fetchYoutube = async (id: string) => {
      setIsLoadingMedia(true);
      try {
        const res = await fetch(`/api/captions?videoId=${id}`);
        const data = await res.json();
        setJpCues(data.ja || []);
        setEnCues(data.en || []);
        setRoCues(data.ro || []);
        
        if (data.title) {
          updateVideoTitle(id, `▶️ ${data.title}`);
          setSavedVideos(getSavedVideos().sort((a, b) => b.addedAt - a.addedAt));
        }

      } catch (err) {
        console.error("Failed to fetch YouTube captions", err);
      }
      setIsLoadingMedia(false);
    };

    if (youtubeId) {
      fetchYoutube(youtubeId);
    } else {
      loadLocal();
    }
  }, [youtubeId]);

  const loadYoutubeVideo = (id: string, urlStr?: string) => {
    setYoutubeId(id);
    if (urlStr) setYoutubeInput(urlStr);
  };

  const handleYoutubeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const match = youtubeInput.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))((\w|-){11})/);
    if (match && match[1]) {
      const newId = match[1];
      loadYoutubeVideo(newId);
      // The actual accurate name saving happens inside fetchYoutube asynchronously!
      // But we save a placeholder here immediately so the UX feels instant.
      saveVideo(newId, 'youtube', `▶️ Loading... (${newId})`);
      setSavedVideos(getSavedVideos().sort((a, b) => b.addedAt - a.addedAt));
    }
  };

  const handleDeleteVideo = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    removeVideo(id);
    setSavedVideos(getSavedVideos().sort((a, b) => b.addedAt - a.addedAt));
  };

  const handleWordClick = (word: string, timecode: number, clientX: number, clientY: number) => {
    setSelectedWord(word);
    setSelectedTimecode(timecode);
  };

  const handleClearQuery = () => {
    setAiQuery(undefined);
  };

  const handleAskAI = (word: string) => {
    setActiveTab("chat");
    setHasOpenedAI(true);
    setAiQuery(word);
  };

  const handleSeek = (time: number) => {
    if (playerRef.current) {
      playerRef.current.seek(time);
    }
  };

  return (
    <main className="min-h-screen p-2 md:p-4 flex flex-col items-center flex-1">
      {/* Compact Header */}
      <header className="w-full max-w-7xl mb-3 flex flex-wrap items-center justify-between gap-4">
        
        {/* Logo and Options */}
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="bg-primary p-1.5 rounded-lg text-white shadow-lg shadow-primary/30">
              <Sparkles size={18} />
            </div>
            <h1 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">
              LangSensei
            </h1>
          </div>
          
          <button 
            onClick={() => setShowInfo(true)}
            className="flex items-center justify-center p-1.5 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors"
            title="How to use"
          >
            <Info size={18} />
          </button>

          <Link href="/deck" className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-colors border bg-white/5 text-white/80 border-white/10 hover:bg-white/10 hover:text-white shadow-sm">
             <Layers size={14} className="text-amber-400" /> Flashcards
          </Link>

          <div className="flex gap-4 text-xs bg-white/5 py-1.5 px-3 rounded-md border border-white/10 items-center shadow-sm">
            <button
              onClick={() => {
                setActiveTab(activeTab === "chat" ? "transcript" : "chat");
                setHasOpenedAI(true);
              }}
              className={`flex items-center gap-1.5 font-bold transition-colors ${
                activeTab === "chat" ? "text-primary" : "text-white/60 hover:text-white"
              }`}
            >
              {activeTab === "chat" ? (
                <> <List size={14} /> Back to Transcript </>
              ) : (
                <> <MessageCircle size={14} /> AI Sensei </>
              )}
            </button>
          </div>
        </div>

        {/* Video Library Dropdown */}
        <div className="relative ml-auto">
          <button 
            onClick={() => setShowLibrary(!showLibrary)}
            className="flex items-center gap-2 px-3 py-1.5 bg-white/5 hover:bg-white/10 rounded-md text-xs font-bold text-white transition-colors border border-white/10 shadow-sm"
          >
            🎥 Select Video
          </button>

          {showLibrary && (
            <div className="absolute top-full right-0 mt-2 w-80 bg-black/90 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl p-4 z-50 flex flex-col gap-4 animate-in fade-in slide-in-from-top-2 max-h-[70vh] overflow-y-auto">
              <div className="flex flex-col gap-2">
                <h3 className="text-white/40 text-[10px] font-bold uppercase tracking-wider mb-1">My Library</h3>
                {savedVideos.length === 0 ? (
                  <div className="text-white/40 text-xs italic p-2 text-center">Empty library.</div>
                ) : (
                  savedVideos.map(video => (
                    <div key={video.id} className="group relative flex items-center">
                      <button 
                        onClick={() => { 
                          if (video.type === 'youtube') {
                            loadYoutubeVideo(video.id, `https://www.youtube.com/watch?v=${video.id}`); 
                          } else {
                            setYoutubeId(null); setYoutubeInput(""); 
                          }
                          setShowLibrary(false); 
                        }}
                        className={`text-xs text-left w-full ${video.type === 'youtube' ? 'bg-red-500/10 hover:bg-red-500/20 border-red-500/20 text-red-200' : 'bg-white/5 hover:bg-white/10 text-white/80 border-white/5'} px-3 py-2.5 rounded-md transition-colors border pr-8 truncate`}
                        title={video.title}
                      >
                        {video.title}
                      </button>
                      <button
                        onClick={(e) => handleDeleteVideo(e, video.id)}
                        className="absolute right-2 p-1.5 text-white/20 hover:text-red-400 hover:bg-red-400/20 rounded transition-colors opacity-0 group-hover:opacity-100"
                        title="Remove from library"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))
                )}
              </div>

              <div className="h-[1px] bg-white/10 w-full"></div>

              <div className="flex flex-col gap-2">
                <h3 className="text-white/40 text-[10px] font-bold uppercase tracking-wider mb-1">Load from YouTube</h3>
                <form onSubmit={(e) => { handleYoutubeSubmit(e); setShowLibrary(false); }} className="flex gap-1.5 w-full items-center">
                  <input
                    type="text"
                    placeholder="Paste URL..."
                    value={youtubeInput}
                    onChange={(e) => setYoutubeInput(e.target.value)}
                    className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-md px-2.5 py-1.5 text-xs text-white placeholder-white/30 focus:outline-none focus:border-primary transition-colors"
                  />
                  <button
                    type="submit"
                    className="bg-primary hover:bg-primary/80 text-white px-3 py-1.5 rounded-md text-xs font-bold transition-colors shrink-0 shadow-sm"
                  >
                    Load
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>

        {/* Global Info Modal Overlay */}
        {showInfo && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-[#111] border border-white/10 rounded-2xl shadow-2xl p-6 max-w-md w-full relative">
              <button 
                onClick={() => setShowInfo(false)}
                className="absolute top-4 right-4 p-1 rounded-md text-white/50 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X size={18} />
              </button>
              
              <div className="flex items-center gap-3 mb-4">
                <div className="bg-primary/20 p-2 rounded-full text-primary">
                  <Info size={24} />
                </div>
                <h2 className="text-lg font-bold text-white">How to use LangSensei</h2>
              </div>
              
              <div className="space-y-4 text-sm text-white/80 leading-relaxed">
                <div className="flex gap-3">
                  <div className="font-bold text-primary shrink-0">1.</div>
                  <p>Click <span className="font-bold text-white">Select Video</span> in the top right corner.</p>
                </div>
                <div className="flex gap-3">
                  <div className="font-bold text-primary shrink-0">2.</div>
                  <p>Paste a YouTube link of any <span className="font-bold text-white">recent video that contains subtitles</span> (e.g. Japanese anime clips, vlogs, or music videos) and hit Load.</p>
                </div>
                <div className="flex gap-3">
                  <div className="font-bold text-primary shrink-0">3.</div>
                  <p>While watching, <span className="font-bold text-white">click on any word</span> in the transcript on the right side to pause the video.</p>
                </div>
                <div className="flex gap-3">
                  <div className="font-bold text-primary shrink-0">4.</div>
                  <p>You can instantly view English dictionary translations or ask the built-in <span className="font-bold text-white">AI Sensei</span> to explain complex sentence grammar!</p>
                </div>
              </div>
              
              <div className="mt-6 flex justify-end">
                <button 
                  onClick={() => setShowInfo(false)}
                  className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-sm font-bold rounded-lg transition-colors"
                >
                  Got it!
                </button>
              </div>
            </div>
          </div>
        )}

      </header>

      {/* Main Content Grid */}
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-[1fr_400px] xl:grid-cols-[1fr_500px] gap-8 flex-1">

        {/* Left Column: Video */}
        <div className="flex flex-col h-[calc(100vh-2rem)] lg:sticky lg:top-4">
          <div className="rounded-2xl overflow-hidden glass p-2 w-full relative shadow-lg">
            {youtubeId ? (
              <YouTubePlayer
                ref={playerRef}
                videoId={youtubeId}
                onTimeUpdate={setVideoTime}
              />
            ) : (
              <VideoPlayer
                ref={playerRef}
                src="/juju/jujutsukaisen6.mp4"
                onTimeUpdate={setVideoTime}
              />
            )}
          </div>
        </div>

        {/* Right Column: AI & Transcript */}
        <div className="flex flex-col h-[calc(100vh-2rem)] lg:sticky lg:top-4 gap-4 relative">
          
          {/* Discreet Floating Controls */}
          {activeTab === "transcript" && (
            <div className="absolute top-2 right-4 z-20 flex gap-3 opacity-60 hover:opacity-100 transition-opacity bg-black/60 px-3 py-1.5 rounded-md border border-white/10 shadow-sm items-center">
              
              <label className="flex items-center gap-1 cursor-pointer hover:text-white text-[10px] uppercase font-bold text-white/60 tracking-wider">
                <input type="checkbox" checked={showRomaji} onChange={(e) => setShowRomaji(e.target.checked)} className="accent-primary w-2.5 h-2.5" />
                Romaji
              </label>
              
              <label className="flex items-center gap-1 cursor-pointer hover:text-white text-[10px] uppercase font-bold text-white/60 tracking-wider">
                <input type="checkbox" checked={showEn} onChange={(e) => setShowEn(e.target.checked)} className="accent-primary w-2.5 h-2.5" />
                English
              </label>

              <div className="w-[1px] h-3 bg-white/20 mx-1"></div>

              <button 
                onClick={() => setIsAutoScroll(!isAutoScroll)}
                className={`flex items-center gap-1 rounded text-[10px] uppercase font-bold tracking-wider transition-colors ${
                  isAutoScroll 
                    ? 'text-primary' 
                    : 'text-white/40 hover:text-white/80'
                }`}
                title="Toggle Auto-Scroll"
              >
                Auto-scroll <span className={isAutoScroll ? "text-primary" : "text-white/40"}>{isAutoScroll ? "ON" : "OFF"}</span>
              </button>
            </div>
          )}

          {/* Tab Content Area */}
          <div className="flex-1 min-h-0 relative">
            <div className={activeTab === "chat" ? "block h-full" : "hidden h-full"}>
              {hasOpenedAI && (
                <AIAssistant
                  initialQuery={aiQuery}
                  onClearQuery={handleClearQuery}
                />
              )}
            </div>
            <div className={activeTab === "transcript" ? "block h-full" : "hidden h-full"}>
              <SubtitleList
                jpCues={jpCues}
                roCues={roCues}
                enCues={enCues}
                currentTime={videoTime}
                isAutoScroll={isAutoScroll}
                showRomaji={showRomaji}
                showEn={showEn}
                selectedWord={selectedWord}
                selectedTimecode={selectedTimecode}
                onWordClick={handleWordClick}
                onAskAI={handleAskAI}
                onSeek={handleSeek}
              />
            </div>
          </div>
        </div>

      </div>
    </main>
  );
}
