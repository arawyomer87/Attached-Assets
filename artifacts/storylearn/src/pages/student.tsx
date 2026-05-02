import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, BookOpen, Lightbulb, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getActiveStory, saveScore, setLatestReport } from "@/lib/store";
import { generateSceneImage } from "@workspace/api-client-react";
import type { GeneratedStory, StoryScene, StoryChoice } from "@workspace/api-client-react";

export default function StudentPortal() {
  const [, setLocation] = useLocation();
  const [story, setStory] = useState<GeneratedStory | null>(null);
  const [studentName, setStudentName] = useState("");
  const [hasStarted, setHasStarted] = useState(false);

  const [currentSceneIndex, setCurrentSceneIndex] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [completedConcepts, setCompletedConcepts] = useState<string[]>([]);
  const [weakConcepts, setWeakConcepts] = useState<string[]>([]);

  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; text: string } | null>(null);
  const [hintVisible, setHintVisible] = useState(false);

  const [sceneImages, setSceneImages] = useState<Record<number, string | null | undefined>>({});

  useEffect(() => {
    const active = getActiveStory();
    if (active) {
      setStory(active);
      const initialImages: Record<number, string | null | undefined> = {};
      active.scenes.forEach((scene, idx) => {
        if (scene.imageUrl) {
          initialImages[idx] = scene.imageUrl;
        } else {
          initialImages[idx] = undefined;
        }
      });
      setSceneImages(initialImages);

      active.scenes.forEach((scene, idx) => {
        if (!scene.imageUrl) {
          generateSceneImage({
            sceneDescription: scene.description,
            storyType: active.storyType,
            dialogue: scene.dialogue || undefined,
          })
            .then((result) => {
              setSceneImages((prev) => ({ ...prev, [idx]: result.imageUrl }));
            })
            .catch(() => {
              setSceneImages((prev) => ({ ...prev, [idx]: null }));
            });
        }
      });
    }
  }, []);

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (studentName.trim() && story) {
      setHasStarted(true);
    }
  };

  const handleShowHint = () => {
    if (!hintVisible) {
      setHintsUsed((prev) => prev + 1);
      setHintVisible(true);
    }
  };

  const handleChoice = (choiceId: string, isCorrect: boolean, scene: StoryScene) => {
    if (selectedChoiceId) return;

    setSelectedChoiceId(choiceId);

    if (isCorrect) {
      setCorrectAnswers((prev) => prev + 1);
      if (!completedConcepts.includes(scene.conceptTested)) {
        setCompletedConcepts((prev) => [...prev, scene.conceptTested]);
      }
      setFeedback({ isCorrect: true, text: scene.correctResponse });
    } else {
      if (!weakConcepts.includes(scene.conceptTested)) {
        setWeakConcepts((prev) => [...prev, scene.conceptTested]);
      }
      setFeedback({ isCorrect: false, text: scene.wrongResponse });
    }

    setTimeout(() => {
      if (currentSceneIndex < story!.scenes.length - 1) {
        setCurrentSceneIndex((prev) => prev + 1);
        setSelectedChoiceId(null);
        setFeedback(null);
        setHintVisible(false);
      } else {
        const totalScenes = story!.scenes.length;
        const finalCorrect = correctAnswers + (isCorrect ? 1 : 0);
        const masteryScore = Math.round((finalCorrect / totalScenes) * 100);
        const finalCompleted = isCorrect
          ? [...completedConcepts, scene.conceptTested]
          : completedConcepts;
        const finalWeak = !isCorrect
          ? [...weakConcepts, scene.conceptTested]
          : weakConcepts;

        saveScore({
          studentName,
          storyTitle: story!.storyTitle,
          correctAnswers: finalCorrect,
          totalScenes,
          hintsUsed,
          masteryScore,
          completedAt: new Date().toISOString(),
        });

        setLatestReport({
          studentName,
          correctAnswers: finalCorrect,
          totalScenes,
          hintsUsed,
          masteryScore,
          completedConcepts: finalCompleted,
          weakConcepts: finalWeak,
        });

        setLocation("/report");
      }
    }, 3000);
  };

  if (!story) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-secondary/10 p-4">
        <Card className="max-w-md w-full text-center p-8 border-secondary/20 shadow-lg">
          <BookOpen className="w-16 h-16 mx-auto mb-4 text-secondary opacity-50" />
          <h2 className="text-2xl font-bold mb-4 text-foreground">لا توجد قصة متاحة</h2>
          <p className="text-muted-foreground mb-8">
            يرجى من المعلم إنشاء وتفعيل قصة من بوابة المعلم أولاً.
          </p>
          <div className="space-y-3">
            <Link href="/">
              <Button variant="outline" className="w-full">العودة للرئيسية</Button>
            </Link>
            <Link href="/scoreboard">
              <Button variant="ghost" className="w-full gap-2">
                <Trophy className="w-4 h-4" />
                عرض لوحة النتائج
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  if (!hasStarted) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-gradient-to-b from-secondary/20 to-accent/20 p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <Card className="border-0 shadow-2xl overflow-hidden">
            <div className="h-32 bg-secondary flex items-center justify-center relative overflow-hidden">
              <Sparkles className="w-12 h-12 text-secondary-foreground relative z-10" />
            </div>
            <CardContent className="p-8">
              <h1 className="text-2xl font-bold text-center mb-2 text-accent">
                {story.storyTitle}
              </h1>
              <p className="text-center text-muted-foreground mb-8 text-sm">
                {story.storySummary}
              </p>

              <form onSubmit={handleStart} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-lg font-medium block text-center">ما اسمك يا بطل؟</label>
                  <Input
                    autoFocus
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="اكتب اسمك هنا..."
                    className="text-center text-lg py-6 bg-muted/50 border-secondary/30 focus-visible:ring-secondary"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={!studentName.trim()}
                  className="w-full py-6 text-lg bg-secondary text-secondary-foreground hover:bg-secondary/90 shadow-md"
                >
                  ابدأ المغامرة
                </Button>
              </form>

              <div className="mt-6 pt-6 border-t border-border">
                <Link href="/scoreboard">
                  <Button variant="ghost" className="w-full gap-2 text-muted-foreground">
                    <Trophy className="w-4 h-4" />
                    عرض لوحة النتائج
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  const currentScene = story.scenes[currentSceneIndex];
  const currentImageState = sceneImages[currentSceneIndex];
  const imageIsLoading = currentImageState === undefined;
  const imageUrl = typeof currentImageState === "string" ? currentImageState : null;
  const totalScenes = story.scenes.length;

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#0d0a14] text-stone-100" dir="rtl">
      <AnimatePresence mode="wait">
        <motion.div
          key={currentSceneIndex}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
          className="absolute inset-0"
        >
          {imageIsLoading ? (
            <div className="absolute inset-0">
              <Skeleton className="w-full h-full rounded-none bg-white/5" />
              <div className="absolute inset-0 flex items-center justify-center">
                <Sparkles className="w-16 h-16 text-amber-400/30 animate-pulse" />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/60" />
            </div>
          ) : imageUrl ? (
            <div className="absolute inset-0">
              <img
                src={imageUrl}
                alt={currentScene.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/55" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.45)_100%)]" />
            </div>
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-950 via-purple-950 to-[#0d0a14]">
              <div className="absolute inset-0 flex items-center justify-center opacity-10">
                <Sparkles className="w-48 h-48 text-amber-400" />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/50" />
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <header className="absolute top-0 left-0 right-0 z-30 px-4 pt-4 pb-3 flex items-center justify-between">
        <h2 className="text-base font-bold text-amber-400 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)] truncate max-w-[45%]">
          {story.storyTitle}
        </h2>
        <div className="flex items-center gap-2">
          <Link href="/scoreboard">
            <button className="px-3 py-1.5 rounded-full bg-black/40 backdrop-blur-md text-xs border border-white/10 flex items-center gap-1.5 hover:bg-black/60 transition-colors shadow-lg">
              <Trophy className="w-3 h-3 text-amber-400" />
              النتائج
            </button>
          </Link>
          <div className="px-3 py-1.5 rounded-full bg-black/40 backdrop-blur-md text-xs border border-white/10 shadow-lg">
            {studentName}
          </div>
        </div>
      </header>

      <AnimatePresence mode="wait">
        <motion.div
          key={`scene-text-${currentSceneIndex}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          className="absolute inset-0 z-20 pointer-events-none"
        >
          <div className="absolute top-[68px] left-4 right-4">
            <span className="text-xs font-bold text-amber-400 uppercase tracking-widest drop-shadow-[0_1px_6px_rgba(0,0,0,1)]">
              {currentScene.title}
            </span>
          </div>

          {currentScene.dialogue && (
            <div className="absolute left-0 right-0 bottom-[340px] sm:bottom-[300px] md:bottom-[260px] flex justify-center px-4">
              <div
                className="relative max-w-sm w-full"
                style={{ transform: "rotate(-1.2deg)" }}
              >
                <div
                  className="bg-white rounded-2xl px-5 py-3 shadow-[5px_5px_0px_rgba(0,0,0,0.85)]"
                  style={{ border: "3px solid #1c1917" }}
                >
                  <p
                    className="text-sm font-extrabold text-stone-900 text-center leading-relaxed line-clamp-3"
                    dir="rtl"
                  >
                    &ldquo;{currentScene.dialogue}&rdquo;
                  </p>
                </div>
                <div
                  className="absolute left-1/2 -translate-x-1/2"
                  style={{ bottom: "-20px", width: 0, height: 0, borderLeft: "14px solid transparent", borderRight: "14px solid transparent", borderTop: "20px solid #1c1917" }}
                />
                <div
                  className="absolute left-1/2 -translate-x-1/2"
                  style={{ bottom: "-14px", width: 0, height: 0, borderLeft: "11px solid transparent", borderRight: "11px solid transparent", borderTop: "15px solid white" }}
                />
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="absolute bottom-0 left-0 right-0 z-30 max-w-2xl mx-auto w-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={`panel-${currentSceneIndex}`}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.45, delay: 0.1 }}
          >
            <div className="mx-3 mb-3 rounded-2xl overflow-hidden border border-white/10 shadow-2xl shadow-black/60 bg-black/45 backdrop-blur-md">
              <div className="px-4 pt-3 pb-1 flex items-center justify-between border-b border-white/5">
                <span className="text-xs text-stone-400">
                  المشهد {currentSceneIndex + 1} من {totalScenes}
                </span>
                <div className="flex gap-1">
                  {Array.from({ length: totalScenes }).map((_, i) => (
                    <div
                      key={i}
                      className={`h-1 rounded-full transition-all duration-300 ${
                        i < currentSceneIndex
                          ? "bg-amber-400 w-4"
                          : i === currentSceneIndex
                          ? "bg-amber-400/80 w-6"
                          : "bg-white/20 w-4"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="px-4 pt-3 pb-1">
                <h4 className="text-base font-bold text-center text-white leading-snug">
                  {currentScene.question}
                </h4>
              </div>

              <div className="px-4 pb-2 space-y-2">
                {currentScene.choices.map((choice: StoryChoice) => {
                  const isSelected = selectedChoiceId === choice.id;
                  const isCorrectChoice = choice.id === currentScene.correctChoice;

                  let btnState = "default";
                  if (selectedChoiceId) {
                    if (isSelected && isCorrectChoice) btnState = "correct";
                    else if (isSelected && !isCorrectChoice) btnState = "wrong";
                    else if (isCorrectChoice) btnState = "missed-correct";
                    else btnState = "disabled";
                  }

                  return (
                    <motion.button
                      key={choice.id}
                      whileHover={!selectedChoiceId ? { scale: 1.015 } : {}}
                      whileTap={!selectedChoiceId ? { scale: 0.985 } : {}}
                      disabled={!!selectedChoiceId}
                      onClick={() => handleChoice(choice.id, isCorrectChoice, currentScene)}
                      className={`w-full text-right px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                        btnState === "default"
                          ? "bg-white/8 border-white/15 hover:border-amber-400/70 hover:bg-white/12 text-stone-100"
                          : btnState === "correct"
                          ? "bg-emerald-900/60 border-emerald-500 text-emerald-200"
                          : btnState === "wrong"
                          ? "bg-red-900/60 border-red-500 text-red-200"
                          : btnState === "missed-correct"
                          ? "bg-white/5 border-emerald-500/40 text-stone-400 opacity-75"
                          : "bg-white/5 border-white/8 text-stone-500 opacity-50"
                      }`}
                    >
                      {choice.text}
                    </motion.button>
                  );
                })}
              </div>

              {!selectedChoiceId && currentScene.hint && (
                <div className="px-4 pb-3">
                  {hintVisible ? (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-amber-950/50 border border-amber-500/25 rounded-xl p-3 flex items-start gap-2"
                    >
                      <Lightbulb className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
                      <p className="text-amber-200 text-xs leading-relaxed">{currentScene.hint}</p>
                    </motion.div>
                  ) : (
                    <button
                      onClick={handleShowHint}
                      className="w-full text-center text-amber-400/50 hover:text-amber-400 text-xs py-1.5 flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      اعرض تلميحاً
                    </button>
                  )}
                </div>
              )}

              {selectedChoiceId && <div className="pb-2" />}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: 60 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className={`fixed bottom-0 left-0 right-0 z-50 px-5 py-5 border-t-2 shadow-2xl backdrop-blur-lg ${
              feedback.isCorrect
                ? "bg-emerald-950/92 border-emerald-500"
                : "bg-red-950/92 border-red-500"
            }`}
          >
            <div className="max-w-2xl mx-auto text-center">
              <h4
                className={`text-xl font-bold mb-1 ${
                  feedback.isCorrect ? "text-emerald-400" : "text-red-400"
                }`}
              >
                {feedback.isCorrect ? "أحسنت! 🌟" : "مسار جديد!"}
              </h4>
              <p className="text-base text-stone-200 leading-relaxed">{feedback.text}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
