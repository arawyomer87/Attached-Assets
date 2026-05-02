import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Sparkles, BookOpen, Lightbulb, Trophy } from "lucide-react";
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

  // Per-scene image state: undefined = loading, null = failed, string = loaded URL
  const [sceneImages, setSceneImages] = useState<Record<number, string | null | undefined>>({});

  useEffect(() => {
    const active = getActiveStory();
    if (active) {
      setStory(active);
      // Pre-populate images from persisted data
      const initialImages: Record<number, string | null | undefined> = {};
      active.scenes.forEach((scene, idx) => {
        if (scene.imageUrl) {
          initialImages[idx] = scene.imageUrl;
        } else {
          initialImages[idx] = undefined; // will be fetched
        }
      });
      setSceneImages(initialImages);

      // Kick off image fetches for scenes that don't have one yet
      active.scenes.forEach((scene, idx) => {
        if (!scene.imageUrl) {
          generateSceneImage({
            sceneDescription: scene.description,
            storyType: active.storyType,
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

  return (
    <div className="min-h-[100dvh] bg-[#1a1423] text-stone-100 flex flex-col">
      <header className="p-4 flex items-center justify-between z-10 relative">
        <h2 className="text-xl font-bold text-amber-400 drop-shadow-sm">{story.storyTitle}</h2>
        <div className="flex items-center gap-3">
          <Link href="/scoreboard">
            <button className="px-3 py-1 rounded-full bg-black/30 backdrop-blur text-xs border border-white/10 flex items-center gap-1 hover:bg-black/50 transition-colors">
              <Trophy className="w-3 h-3 text-amber-400" />
              النتائج
            </button>
          </Link>
          <div className="px-3 py-1 rounded-full bg-black/30 backdrop-blur text-sm border border-white/10">
            المغامر: {studentName}
          </div>
        </div>
      </header>

      <main className="flex-grow flex flex-col max-w-3xl mx-auto w-full relative z-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSceneIndex}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            transition={{ duration: 0.5 }}
            className="flex-grow flex flex-col"
          >
            {imageIsLoading ? (
              <div className="w-full aspect-video rounded-t-2xl overflow-hidden relative shadow-2xl shadow-black/50 border-b-4 border-amber-500/30">
                <Skeleton className="w-full h-full rounded-none bg-white/10" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Sparkles className="w-10 h-10 text-amber-400/40 animate-pulse" />
                </div>
              </div>
            ) : imageUrl ? (
              <div className="w-full aspect-video rounded-t-2xl overflow-hidden relative shadow-2xl shadow-black/50 border-b-4 border-amber-500/30">
                <img
                  src={imageUrl}
                  alt={currentScene.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1a1423] via-transparent to-transparent" />
              </div>
            ) : (
              <div className="w-full aspect-video rounded-t-2xl overflow-hidden relative shadow-2xl shadow-black/50 bg-gradient-to-br from-indigo-900 to-purple-900 border-b-4 border-amber-500/30 flex items-center justify-center">
                <Sparkles className="w-20 h-20 text-amber-400/30" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1a1423] via-transparent to-transparent" />
              </div>
            )}

            <div className="px-6 pb-6 pt-2 flex-grow flex flex-col">
              <h3 className="text-3xl font-extrabold text-amber-400 mb-4">
                {currentScene.title}
              </h3>
              <p className="text-lg leading-relaxed text-stone-300 mb-6">
                {currentScene.description}
              </p>

              {currentScene.dialogue && (
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4 mb-8 relative">
                  <div className="absolute top-4 -right-2 w-4 h-4 bg-white/5 border-t border-r border-white/10 transform rotate-45" />
                  <p className="text-xl font-medium text-amber-200 italic leading-loose">
                    "{currentScene.dialogue}"
                  </p>
                </div>
              )}

              <div className="mt-auto">
                <div className="bg-black/40 border border-amber-500/20 rounded-2xl p-6 mb-4">
                  <h4 className="text-xl font-bold mb-6 text-center text-white">
                    {currentScene.question}
                  </h4>

                  <div className="space-y-4">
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
                          whileHover={!selectedChoiceId ? { scale: 1.02 } : {}}
                          whileTap={!selectedChoiceId ? { scale: 0.98 } : {}}
                          disabled={!!selectedChoiceId}
                          onClick={() => handleChoice(choice.id, isCorrectChoice, currentScene)}
                          className={`w-full text-right p-5 rounded-xl border-2 text-lg font-medium transition-all ${
                            btnState === "default"
                              ? "bg-[#2d2438] border-[#3f334d] hover:border-amber-400 hover:bg-[#3f334d]"
                              : btnState === "correct"
                                ? "bg-emerald-900/50 border-emerald-500 text-emerald-200"
                                : btnState === "wrong"
                                  ? "bg-amber-900/50 border-amber-500 text-amber-200"
                                  : btnState === "missed-correct"
                                    ? "bg-[#2d2438] border-emerald-500/50 text-stone-400 opacity-70"
                                    : "bg-[#2d2438] border-[#3f334d] text-stone-500 opacity-50"
                          }`}
                        >
                          {choice.text}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Hint button — only shown before answering */}
                {!selectedChoiceId && currentScene.hint && (
                  <div className="mb-2">
                    {hintVisible ? (
                      <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-amber-950/60 border border-amber-500/30 rounded-xl p-4 flex items-start gap-3"
                      >
                        <Lightbulb className="w-5 h-5 text-amber-400 mt-0.5 shrink-0" />
                        <p className="text-amber-200 text-sm leading-relaxed">
                          {currentScene.hint}
                        </p>
                      </motion.div>
                    ) : (
                      <button
                        onClick={handleShowHint}
                        className="w-full text-center text-amber-400/60 hover:text-amber-400 text-sm py-2 flex items-center justify-center gap-2 transition-colors"
                      >
                        <Lightbulb className="w-4 h-4" />
                        اعرض تلميحاً
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </main>

      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className={`fixed bottom-0 left-0 right-0 z-50 p-6 border-t-2 shadow-2xl backdrop-blur-md ${
              feedback.isCorrect
                ? "bg-emerald-950/90 border-emerald-500"
                : "bg-amber-950/90 border-amber-500"
            }`}
          >
            <div className="max-w-3xl mx-auto text-center">
              <h4
                className={`text-2xl font-bold mb-2 ${
                  feedback.isCorrect ? "text-emerald-400" : "text-amber-400"
                }`}
              >
                {feedback.isCorrect ? "أحسنت!" : "مسار جديد!"}
              </h4>
              <p className="text-xl text-stone-200">{feedback.text}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
