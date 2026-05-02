import { useState, useEffect, useRef } from "react";
import { useLocation, Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, BookOpen, Lightbulb, Trophy, ArrowLeft, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getActiveStory, saveScore, setLatestReport } from "@/lib/store";
import { generateSceneImage } from "@workspace/api-client-react";
import type {
  GeneratedStory,
  StoryScene,
  StoryChoice,
  SuccessScene,
  CorrectiveScene,
} from "@workspace/api-client-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { translate } from "@/lib/translations";

type ImageKey = string;
type SceneView = "scene" | "followup";

const mainKey = (idx: number): ImageKey => `m-${idx}`;
const successKey = (idx: number): ImageKey => `s-${idx}`;
const correctiveKey = (idx: number): ImageKey => `c-${idx}`;

export default function StudentPortal() {
  const [, setLocation] = useLocation();
  const [story, setStory] = useState<GeneratedStory | null>(null);
  const [legacyStory, setLegacyStory] = useState(false);
  const [studentName, setStudentName] = useState("");
  const [hasStarted, setHasStarted] = useState(false);

  const [currentSceneIndex, setCurrentSceneIndex] = useState(0);
  const [view, setView] = useState<SceneView>("scene");
  const [followupKind, setFollowupKind] = useState<"success" | "corrective">("success");

  const sceneResultsRef = useRef<boolean[]>([]);
  const completedConceptsRef = useRef<string[]>([]);
  const weakConceptsRef = useRef<string[]>([]);
  const hintsUsedRef = useRef<number>(0);

  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [hintVisible, setHintVisible] = useState(false);

  const [followupChoiceId, setFollowupChoiceId] = useState<string | null>(null);
  const [followupResolved, setFollowupResolved] = useState(false);

  const [sceneImages, setSceneImages] = useState<Record<ImageKey, string | null | undefined>>({});

  const { language, isRTL } = useLanguage();
  const tr = (key: string) => translate(key, language);

  useEffect(() => {
    const active = getActiveStory();
    if (!active) return;

    const hasFollowups = active.scenes.every(
      (scene) => scene.successScene && scene.correctiveScene,
    );
    if (!hasFollowups) {
      console.warn("Active story is missing follow-up scenes; teacher must regenerate.");
      setLegacyStory(true);
      return;
    }

    setStory(active);

    const initialImages: Record<ImageKey, string | null | undefined> = {};
    active.scenes.forEach((scene, idx) => {
      initialImages[mainKey(idx)] = scene.imageUrl ?? undefined;
      initialImages[successKey(idx)] = scene.successScene.imageUrl ?? undefined;
      initialImages[correctiveKey(idx)] = scene.correctiveScene.imageUrl ?? undefined;
    });
    setSceneImages(initialImages);

    const storyLanguage = (active as GeneratedStory & { language?: string }).language ?? "ar";

    active.scenes.forEach((scene, idx) => {
      if (!scene.imageUrl) {
        generateSceneImage({
          sceneDescription: scene.description,
          storyType: active.storyType,
          dialogue: scene.dialogue || undefined,
          language: storyLanguage,
        } as Parameters<typeof generateSceneImage>[0])
          .then((result) => {
            setSceneImages((prev) => ({ ...prev, [mainKey(idx)]: result.imageUrl }));
          })
          .catch(() => {
            setSceneImages((prev) => ({ ...prev, [mainKey(idx)]: null }));
          });
      }

      if (!scene.successScene.imageUrl && scene.successScene.imagePrompt) {
        generateSceneImage({
          sceneDescription: scene.successScene.imagePrompt,
          storyType: active.storyType,
          language: storyLanguage,
        } as Parameters<typeof generateSceneImage>[0])
          .then((result) => {
            setSceneImages((prev) => ({ ...prev, [successKey(idx)]: result.imageUrl }));
          })
          .catch(() => {
            setSceneImages((prev) => ({ ...prev, [successKey(idx)]: null }));
          });
      }

      if (!scene.correctiveScene.imageUrl && scene.correctiveScene.imagePrompt) {
        generateSceneImage({
          sceneDescription: scene.correctiveScene.imagePrompt,
          storyType: active.storyType,
          language: storyLanguage,
        } as Parameters<typeof generateSceneImage>[0])
          .then((result) => {
            setSceneImages((prev) => ({ ...prev, [correctiveKey(idx)]: result.imageUrl }));
          })
          .catch(() => {
            setSceneImages((prev) => ({ ...prev, [correctiveKey(idx)]: null }));
          });
      }
    });
  }, []);

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (studentName.trim() && story) {
      setHasStarted(true);
    }
  };

  const handleShowHint = () => {
    if (!hintVisible) {
      hintsUsedRef.current += 1;
      setHintVisible(true);
    }
  };

  const finishStory = () => {
    const totalScenes = story!.scenes.length;
    const finalCorrect = sceneResultsRef.current.filter(Boolean).length;
    const masteryScore = Math.round((finalCorrect / totalScenes) * 100);

    saveScore({
      studentName,
      storyTitle: story!.storyTitle,
      correctAnswers: finalCorrect,
      totalScenes,
      hintsUsed: hintsUsedRef.current,
      masteryScore,
      completedAt: new Date().toISOString(),
    });

    setLatestReport({
      studentName,
      correctAnswers: finalCorrect,
      totalScenes,
      hintsUsed: hintsUsedRef.current,
      masteryScore,
      completedConcepts: completedConceptsRef.current,
      weakConcepts: weakConceptsRef.current,
    });

    setLocation("/report");
  };

  const advanceToNextScene = () => {
    if (currentSceneIndex < story!.scenes.length - 1) {
      setCurrentSceneIndex((prev) => prev + 1);
      setView("scene");
      setSelectedChoiceId(null);
      setHintVisible(false);
      setFollowupChoiceId(null);
      setFollowupResolved(false);
    } else {
      finishStory();
    }
  };

  const handleChoice = (choiceId: string, isCorrect: boolean, scene: StoryScene) => {
    if (selectedChoiceId) return;

    setSelectedChoiceId(choiceId);
    sceneResultsRef.current = [...sceneResultsRef.current, isCorrect];

    if (isCorrect) {
      if (!completedConceptsRef.current.includes(scene.conceptTested)) {
        completedConceptsRef.current = [...completedConceptsRef.current, scene.conceptTested];
      }
    } else {
      if (!weakConceptsRef.current.includes(scene.conceptTested)) {
        weakConceptsRef.current = [...weakConceptsRef.current, scene.conceptTested];
      }
    }

    setTimeout(() => {
      setFollowupKind(isCorrect ? "success" : "corrective");
      setView("followup");
    }, 700);
  };

  const handleFollowupChoice = (choiceId: string) => {
    if (followupChoiceId) return;
    setFollowupChoiceId(choiceId);
    setFollowupResolved(true);
  };

  if (!story) {
    return (
      <div
        className="min-h-[100dvh] flex flex-col items-center justify-center bg-secondary/10 p-4"
        dir={isRTL ? "rtl" : "ltr"}
      >
        <Card className="max-w-md w-full text-center p-8 border-secondary/20 shadow-lg">
          <BookOpen className="w-16 h-16 mx-auto mb-4 text-secondary opacity-50" />
          <h2 className="text-2xl font-bold mb-4 text-foreground">
            {legacyStory ? tr("student.legacyStory.title") : tr("student.noStory.title")}
          </h2>
          <p className="text-muted-foreground mb-8">
            {legacyStory ? tr("student.legacyStory.desc") : tr("student.noStory.desc")}
          </p>
          <div className="space-y-3">
            <Link href="/">
              <Button variant="outline" className="w-full">{tr("student.backHome")}</Button>
            </Link>
            <Link href="/scoreboard">
              <Button variant="ghost" className="w-full gap-2">
                <Trophy className="w-4 h-4" />
                {tr("student.viewScoreboard")}
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  if (!hasStarted) {
    return (
      <div
        className="min-h-[100dvh] flex flex-col items-center justify-center bg-gradient-to-b from-secondary/20 to-accent/20 p-4"
        dir={isRTL ? "rtl" : "ltr"}
      >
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
                  <label className="text-lg font-medium block text-center">
                    {tr("student.namePrompt")}
                  </label>
                  <Input
                    autoFocus
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder={tr("student.namePlaceholder")}
                    className="text-center text-lg py-6 bg-muted/50 border-secondary/30 focus-visible:ring-secondary"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={!studentName.trim()}
                  className="w-full py-6 text-lg bg-secondary text-secondary-foreground hover:bg-secondary/90 shadow-md"
                >
                  {tr("student.startAdventure")}
                </Button>
              </form>

              <div className="mt-6 pt-6 border-t border-border">
                <Link href="/scoreboard">
                  <Button variant="ghost" className="w-full gap-2 text-muted-foreground">
                    <Trophy className="w-4 h-4" />
                    {tr("student.viewScoreboard")}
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
  const totalScenes = story.scenes.length;

  if (view === "followup") {
    return (
      <FollowupView
        sceneIndex={currentSceneIndex}
        kind={followupKind}
        success={currentScene.successScene}
        corrective={currentScene.correctiveScene}
        successImage={sceneImages[successKey(currentSceneIndex)]}
        correctiveImage={sceneImages[correctiveKey(currentSceneIndex)]}
        followupChoiceId={followupChoiceId}
        followupResolved={followupResolved}
        studentName={studentName}
        storyTitle={story.storyTitle}
        onFollowupChoice={handleFollowupChoice}
        onContinue={advanceToNextScene}
        language={language}
      />
    );
  }

  const currentImageState = sceneImages[mainKey(currentSceneIndex)];
  const imageIsLoading = currentImageState === undefined;
  const imageUrl = typeof currentImageState === "string" ? currentImageState : null;

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#0a1f1c] text-stone-100" dir={isRTL ? "rtl" : "ltr"}>
      <AnimatePresence mode="wait">
        <motion.div
          key={`scene-${currentSceneIndex}`}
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
            <div className="absolute inset-0 bg-gradient-to-br from-teal-950 via-[#0d2b27] to-[#0a1f1c]">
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
              {tr("common.results")}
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
                    dir={isRTL ? "rtl" : "ltr"}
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
                  {tr("student.scene")} {currentSceneIndex + 1} {tr("student.of")} {totalScenes}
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
                      className={`w-full ${isRTL ? "text-right" : "text-left"} px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                        btnState === "default"
                          ? "bg-white/8 border-white/15 hover:border-amber-400/70 hover:bg-white/12 text-stone-100"
                          : btnState === "correct"
                          ? "bg-emerald-900/60 border-emerald-500 text-emerald-200"
                          : btnState === "wrong"
                          ? "bg-amber-900/60 border-amber-500 text-amber-200"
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
                      {tr("student.showHint")}
                    </button>
                  )}
                </div>
              )}

              {selectedChoiceId && <div className="pb-2" />}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

interface FollowupViewProps {
  sceneIndex: number;
  kind: "success" | "corrective";
  success: SuccessScene;
  corrective: CorrectiveScene;
  successImage: string | null | undefined;
  correctiveImage: string | null | undefined;
  followupChoiceId: string | null;
  followupResolved: boolean;
  studentName: string;
  storyTitle: string;
  onFollowupChoice: (choiceId: string) => void;
  onContinue: () => void;
  language: "ar" | "en";
}

function FollowupView({
  sceneIndex,
  kind,
  success,
  corrective,
  successImage,
  correctiveImage,
  followupChoiceId,
  followupResolved,
  studentName,
  storyTitle,
  onFollowupChoice,
  onContinue,
  language,
}: FollowupViewProps) {
  const tr = (key: string) => translate(key, language);
  const isRTL = language === "ar";
  const isSuccess = kind === "success";
  const scene = isSuccess ? success : corrective;
  const imageState = isSuccess ? successImage : correctiveImage;
  const imageIsLoading = imageState === undefined;
  const imageUrl = typeof imageState === "string" ? imageState : null;

  const accentText = isSuccess ? "text-emerald-300" : "text-amber-300";
  const accentBg = isSuccess
    ? "from-emerald-950/85 via-emerald-900/40 to-transparent"
    : "from-amber-950/85 via-amber-900/40 to-transparent";
  const badgeBg = isSuccess
    ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-200"
    : "bg-amber-500/20 border-amber-400/40 text-amber-200";

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#0a1f1c] text-stone-100" dir={isRTL ? "rtl" : "ltr"}>
      <AnimatePresence mode="wait">
        <motion.div
          key={`fu-${kind}-${sceneIndex}`}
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
              <div className={`absolute inset-0 bg-gradient-to-t ${accentBg}`} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/55" />
            </div>
          ) : imageUrl ? (
            <div className="absolute inset-0">
              <img
                src={imageUrl}
                alt={scene.title}
                className="w-full h-full object-cover"
              />
              <div className={`absolute inset-0 bg-gradient-to-t ${accentBg} mix-blend-multiply opacity-70`} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/55" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.45)_100%)]" />
            </div>
          ) : (
            <div className={`absolute inset-0 bg-gradient-to-br ${isSuccess ? "from-emerald-950 via-emerald-900 to-[#0a1f1c]" : "from-amber-950 via-amber-900 to-[#0a1f1c]"}`}>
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
          {storyTitle}
        </h2>
        <div className="flex items-center gap-2">
          <div className={`px-3 py-1.5 rounded-full backdrop-blur-md text-xs border shadow-lg ${badgeBg}`}>
            {isSuccess ? tr("student.excellent") : tr("student.explanationMoment")}
          </div>
          <div className="px-3 py-1.5 rounded-full bg-black/40 backdrop-blur-md text-xs border border-white/10 shadow-lg">
            {studentName}
          </div>
        </div>
      </header>

      <AnimatePresence mode="wait">
        <motion.div
          key={`fu-text-${kind}-${sceneIndex}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="absolute top-[64px] left-4 right-4 z-20"
        >
          <div className="flex items-center gap-2 mb-2">
            {isSuccess ? (
              <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
            ) : (
              <Heart className="w-3.5 h-3.5 text-amber-300" />
            )}
            <span className={`text-xs font-bold uppercase tracking-widest drop-shadow-[0_1px_6px_rgba(0,0,0,1)] ${accentText}`}>
              {scene.title}
            </span>
          </div>
        </motion.div>
      </AnimatePresence>

      <div className="absolute bottom-0 left-0 right-0 z-30 max-w-2xl mx-auto w-full">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.15 }}
        >
          <div className={`mx-3 mb-3 rounded-2xl overflow-hidden border shadow-2xl shadow-black/60 backdrop-blur-md ${
            isSuccess
              ? "border-emerald-400/30 bg-emerald-950/55"
              : "border-amber-400/30 bg-amber-950/55"
          }`}>
            <div className="px-4 pt-4 pb-3">
              <p className="text-sm leading-relaxed text-stone-100 font-medium">
                {scene.narrativeText}
              </p>
            </div>

            {isSuccess ? (
              <div className="px-4 pb-4">
                <Button
                  onClick={onContinue}
                  className="w-full gap-2 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold shadow-lg"
                >
                  {tr("common.continue")}
                  <ArrowLeft className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <>
                <div className="px-4 pt-1 pb-1 border-t border-amber-400/20">
                  <h4 className="text-base font-bold text-center text-amber-100 leading-snug pt-3">
                    {corrective.followUpQuestion}
                  </h4>
                </div>

                <div className="px-4 pt-2 pb-2 space-y-2">
                  {corrective.followUpChoices.map((choice) => {
                    const isSelected = followupChoiceId === choice.id;
                    const isCorrectChoice = choice.id === corrective.followUpCorrectChoice;

                    let btnState = "default";
                    if (followupChoiceId) {
                      if (isSelected && isCorrectChoice) btnState = "correct";
                      else if (isSelected && !isCorrectChoice) btnState = "wrong";
                      else if (isCorrectChoice) btnState = "missed-correct";
                      else btnState = "disabled";
                    }

                    return (
                      <motion.button
                        key={choice.id}
                        whileHover={!followupChoiceId ? { scale: 1.015 } : {}}
                        whileTap={!followupChoiceId ? { scale: 0.985 } : {}}
                        disabled={!!followupChoiceId}
                        onClick={() => onFollowupChoice(choice.id)}
                        className={`w-full ${isRTL ? "text-right" : "text-left"} px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                          btnState === "default"
                            ? "bg-white/10 border-amber-300/40 hover:border-amber-300/80 hover:bg-white/15 text-stone-100"
                            : btnState === "correct"
                            ? "bg-emerald-800/70 border-emerald-400 text-emerald-100"
                            : btnState === "wrong"
                            ? "bg-amber-800/70 border-amber-400 text-amber-100"
                            : btnState === "missed-correct"
                            ? "bg-white/5 border-emerald-500/40 text-stone-300 opacity-80"
                            : "bg-white/5 border-white/8 text-stone-400 opacity-50"
                        }`}
                      >
                        {choice.text}
                      </motion.button>
                    );
                  })}
                </div>

                {followupResolved && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35 }}
                    className="px-4 pb-4 pt-1 space-y-3"
                  >
                    <div className="bg-amber-900/40 border border-amber-400/30 rounded-xl px-3 py-2">
                      <p className="text-xs text-amber-100 leading-relaxed">
                        {followupChoiceId === corrective.followUpCorrectChoice
                          ? corrective.followUpCorrectResponse
                          : tr("student.keepTrying")}
                      </p>
                    </div>
                    <Button
                      onClick={onContinue}
                      className="w-full gap-2 bg-amber-500 hover:bg-amber-400 text-amber-950 font-bold shadow-lg"
                    >
                      {tr("common.continue")}
                      <ArrowLeft className="w-4 h-4" />
                    </Button>
                  </motion.div>
                )}
              </>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
