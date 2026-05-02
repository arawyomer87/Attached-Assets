import { useState, useCallback } from "react";
import { Link, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Plus, BookOpen, Trophy, ArrowRight, Play, Loader2, Sparkles, Share2, Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  useGenerateStory,
  useSaveLesson,
  useListLessons,
  useDeleteLesson,
  generateSceneImage,
  getListLessonsQueryKey,
} from "@workspace/api-client-react";
import type { LessonRecord, GeneratedStory, StoryScene } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { setActiveStory } from "@/lib/store";
import type { PersistedStory } from "@/lib/store";
import ScoreboardTable from "./scoreboard";
import { useLanguage } from "@/contexts/LanguageContext";
import { translate } from "@/lib/translations";

const makeStoryFormSchema = (lang: "ar" | "en") =>
  z.object({
    subject: z.string().min(2, translate("form.subject.error", lang)),
    gradeLevel: z.string().min(1, translate("form.gradeLevel.error", lang)),
    learningObjective: z.string().min(5, translate("form.objective.error", lang)),
    storyType: z.enum(["Fantasy", "Sci-Fi", "Crime", "Investigation", "Dream World", "Anime"]),
    lessonContent: z.string().min(10, translate("form.lessonContent.error", lang)),
  });

type StoryFormValues = z.infer<ReturnType<typeof makeStoryFormSchema>>;

const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

export default function TeacherPortal() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [previewStory, setPreviewStory] = useState<GeneratedStory | null>(null);
  const [sceneImageUrls, setSceneImageUrls] = useState<Record<number, string | null>>({});
  const [isSavingToDB, setIsSavingToDB] = useState(false);
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { language, isRTL } = useLanguage();
  const tr = (key: string) => translate(key, language);
  const locale = language === "ar" ? "ar-SA" : "en-US";

  const { data: lessons = [], isLoading: isLoadingLessons } = useListLessons();

  const saveLessonMutation = useSaveLesson({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListLessonsQueryKey() });
      },
    },
  });

  const deleteLessonMutation = useDeleteLesson({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListLessonsQueryKey() });
        toast({ title: "تم الحذف", description: "تم حذف القصة بنجاح" });
      },
      onError: () => {
        toast({ variant: "destructive", title: "خطأ", description: "فشل حذف القصة" });
      },
    },
  });

  // Strip all base64 imageUrls before sending to DB — images are large blobs
  // that the student page regenerates on demand, so we never need to persist them.
  const stripImagesFromStory = useCallback((story: GeneratedStory): GeneratedStory => ({
    ...story,
    scenes: story.scenes.map((s) => ({
      ...s,
      imageUrl: undefined,
      successScene: s.successScene ? { ...s.successScene, imageUrl: undefined } : s.successScene,
      correctiveScene: s.correctiveScene
        ? { ...s.correctiveScene, imageUrl: undefined }
        : s.correctiveScene,
    })),
  }), []);

  // Load scene images progressively for the preview dialog only (not persisted to DB)
  const loadSceneImagesForPreview = useCallback((story: GeneratedStory) => {
    story.scenes.forEach(async (scene, idx) => {
      try {
        const result = await generateSceneImage({
          sceneDescription: scene.description,
          storyType: story.storyType,
          dialogue: scene.dialogue,
        });
        setSceneImageUrls((prev) => ({ ...prev, [idx]: result.imageUrl }));
        setPreviewStory((prev) =>
          prev
            ? {
                ...prev,
                scenes: prev.scenes.map((s, i) =>
                  i === idx ? { ...s, imageUrl: result.imageUrl } : s,
                ),
              }
            : prev,
        );
      } catch {
        setSceneImageUrls((prev) => ({ ...prev, [idx]: null }));
      }
    });
  }, []);

  const generateMutation = useGenerateStory({
    mutation: {
      onSuccess: (data) => {
        setPreviewStory(data);
        setSceneImageUrls({});
        toast({
          title: tr("teacher.generatedSuccess"),
          description: tr("teacher.generatedDesc"),
        });

        // Save to DB immediately (text only, no images) — fast and reliable
        (async () => {
          setIsSavingToDB(true);
          try {
            await saveLessonMutation.mutateAsync({ data: stripImagesFromStory(data) });
          } catch {
            toast({
              variant: "destructive",
              title: language === "ar" ? "تعذّر الحفظ" : "Save failed",
              description: language === "ar"
                ? "تم توليد القصة لكن فشل حفظها. يمكنك مشاركتها الآن."
                : "Story generated but couldn't be saved. You can still share it.",
            });
          } finally {
            setIsSavingToDB(false);
          }
        })();

        // Load images in parallel for the preview dialog only
        loadSceneImagesForPreview(data);
      },
      onError: () => {
        toast({
          variant: "destructive",
          title: tr("teacher.error"),
          description: tr("teacher.errorDesc"),
        });
      },
    },
  });

  const storyFormSchema = makeStoryFormSchema(language);

  const form = useForm<StoryFormValues>({
    resolver: zodResolver(storyFormSchema),
    defaultValues: {
      subject: "",
      gradeLevel: "",
      learningObjective: "",
      storyType: "Fantasy",
      lessonContent: "",
    },
  });

  const onSubmit = (data: StoryFormValues) => {
    generateMutation.mutate({ data: { ...data, language } as typeof data });
  };

  const handleShare = (story: LessonRecord | GeneratedStory) => {
    // Strip base64 imageUrls from scenes before writing to localStorage
    // (student page regenerates images on demand; base64 blobs exceed quota)
    const scenesWithoutImages = story.scenes.map((s) => ({
      ...s,
      imageUrl: undefined,
      successScene: s.successScene ? { ...s.successScene, imageUrl: undefined } : s.successScene,
      correctiveScene: s.correctiveScene ? { ...s.correctiveScene, imageUrl: undefined } : s.correctiveScene,
    }));
    const persisted: PersistedStory = {
      ...story,
      scenes: scenesWithoutImages,
      id: "id" in story ? story.id : crypto.randomUUID(),
      createdAt: "createdAt" in story ? story.createdAt : new Date().toISOString(),
    };
    setActiveStory(persisted);
    setIsDialogOpen(false);
    setLocation("/student");
  };

  const handleDelete = (id: string) => {
    deleteLessonMutation.mutate({ id });
  };

  const isPending = generateMutation.isPending || isSavingToDB;

  return (
    <div className="min-h-[100dvh] bg-background" dir={isRTL ? "rtl" : "ltr"}>
      <header className="bg-primary text-primary-foreground border-b sticky top-0 z-10 shadow-sm">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-lg">
              <GraduationCapIcon className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold">{tr("teacher.header")}</h1>
          </div>
          <Link href="/">
            <Button
              variant="ghost"
              className="text-primary-foreground hover:bg-white/20 hover:text-white"
            >
              <ArrowRight className={`w-4 h-4 ${isRTL ? "ml-2" : "mr-2"}`} />
              {tr("common.back")}
            </Button>
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-3xl font-bold text-foreground">{tr("teacher.dashboard")}</h2>

          <Dialog
            open={isDialogOpen}
            onOpenChange={(open) => {
              setIsDialogOpen(open);
              if (!open) {
                setPreviewStory(null);
                setSceneImageUrls({});
              }
            }}
          >
            <DialogTrigger asChild>
              <Button size="lg" className="gap-2">
                <Plus className="w-5 h-5" />
                {tr("teacher.newStory")}
              </Button>
            </DialogTrigger>
            <DialogContent
              className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto"
              dir={isRTL ? "rtl" : "ltr"}
            >
              <DialogHeader>
                <DialogTitle className="text-2xl">{tr("teacher.generateTitle")}</DialogTitle>
              </DialogHeader>

              {previewStory ? (
                <div className="space-y-6 py-4">
                  <div className="bg-muted p-6 rounded-lg border">
                    <h3 className="text-xl font-bold text-primary mb-2">
                      {previewStory.storyTitle}
                    </h3>
                    <p className="text-muted-foreground mb-4">{previewStory.storySummary}</p>
                    <div className="flex gap-2 mb-6">
                      <Badge variant="outline">{previewStory.subject}</Badge>
                      <Badge variant="outline">{previewStory.gradeLevel}</Badge>
                      <Badge variant="secondary">{previewStory.storyType}</Badge>
                    </div>
                    <div className="space-y-3">
                      <h4 className="font-semibold">
                        {tr("teacher.scenes")} ({previewStory.scenes.length}):
                      </h4>
                      {previewStory.scenes.map((scene, idx) => {
                        const imgUrl = sceneImageUrls[idx];
                        const isLoading = !(idx in sceneImageUrls);
                        return (
                          <div key={idx} className="bg-background rounded-lg border overflow-hidden">
                            {isLoading ? (
                              <Skeleton className="w-full h-32" />
                            ) : imgUrl ? (
                              <img
                                src={imgUrl}
                                alt={scene.title}
                                className="w-full h-32 object-cover"
                              />
                            ) : (
                              <div className="w-full h-32 bg-muted/50 flex items-center justify-center">
                                <Sparkles className="w-6 h-6 text-muted-foreground/40" />
                              </div>
                            )}
                            <div className="p-3 text-sm">
                              <span className="font-bold text-primary">{scene.title}</span>
                              <span className="text-muted-foreground"> — {scene.conceptTested}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  {isSavingToDB && (
                    <p className="text-sm text-muted-foreground text-center flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      جاري حفظ القصة في قاعدة البيانات...
                    </p>
                  )}
                  <div className="flex justify-end gap-3">
                    <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                      {tr("common.close")}
                    </Button>
                    <Button
                      onClick={() => handleShare(previewStory)}
                      className="gap-2"
                    >
                      <Share2 className="w-4 h-4" />
                      {tr("teacher.shareWithStudents")}
                    </Button>
                  </div>
                </div>
              ) : (
                <Form {...form}>
                  <form
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="space-y-4 py-4"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="subject"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>{tr("form.subject")}</FormLabel>
                            <FormControl>
                              <Input placeholder={tr("form.subject.placeholder")} {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="gradeLevel"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>{tr("form.gradeLevel")}</FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder={tr("form.gradeLevel.placeholder")} />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {GRADES.map((grade) => (
                                  <SelectItem
                                    key={grade}
                                    value={translate(`grade.${grade}`, language)}
                                  >
                                    {translate(`grade.${grade}`, language)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="learningObjective"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{tr("form.objective")}</FormLabel>
                          <FormControl>
                            <Input
                              placeholder={tr("form.objective.placeholder")}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="storyType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{tr("form.storyType")}</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder={tr("form.storyType.placeholder")} />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="Fantasy">{tr("storyType.Fantasy")}</SelectItem>
                              <SelectItem value="Sci-Fi">{tr("storyType.Sci-Fi")}</SelectItem>
                              <SelectItem value="Crime">{tr("storyType.Crime")}</SelectItem>
                              <SelectItem value="Investigation">{tr("storyType.Investigation")}</SelectItem>
                              <SelectItem value="Dream World">{tr("storyType.DreamWorld")}</SelectItem>
                              <SelectItem value="Anime">{tr("storyType.Anime")}</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="lessonContent"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{tr("form.lessonContent")}</FormLabel>
                          <FormControl>
                            <Textarea
                              className="min-h-[120px]"
                              placeholder={tr("form.lessonContent.placeholder")}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="pt-4 flex justify-end">
                      <Button
                        type="submit"
                        disabled={isPending}
                        className="gap-2 w-full md:w-auto"
                      >
                        {isPending ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Sparkles className="w-4 h-4" />
                        )}
                        {isPending ? tr("teacher.generating") : tr("teacher.generate")}
                      </Button>
                    </div>
                  </form>
                </Form>
              )}
            </DialogContent>
          </Dialog>
        </div>

        <Tabs defaultValue="stories" className="w-full">
          <TabsList className="w-full max-w-md mx-auto grid grid-cols-2 mb-8 bg-background border">
            <TabsTrigger
              value="stories"
              className="text-base py-3 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              <BookOpen className={`w-4 h-4 ${isRTL ? "ml-2" : "mr-2"}`} />
              {tr("teacher.tab.stories")}
            </TabsTrigger>
            <TabsTrigger
              value="scoreboard"
              className="text-base py-3 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              <Trophy className={`w-4 h-4 ${isRTL ? "ml-2" : "mr-2"}`} />
              {tr("teacher.tab.scoreboard")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="stories" className="mt-0">
            {isLoadingLessons ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="overflow-hidden">
                    <CardHeader className="pb-4 border-b">
                      <Skeleton className="h-5 w-24 mb-2" />
                      <Skeleton className="h-6 w-full mb-2" />
                      <Skeleton className="h-4 w-3/4" />
                    </CardHeader>
                    <CardContent className="py-4">
                      <Skeleton className="h-5 w-32" />
                    </CardContent>
                    <CardFooter className="border-t bg-muted/10 pt-4 pb-4 px-4">
                      <Skeleton className="h-9 w-full" />
                    </CardFooter>
                  </Card>
                ))}
              </div>
            ) : lessons.length === 0 ? (
              <div className="text-center py-20 bg-background rounded-xl border border-dashed border-muted-foreground/30">
                <BookOpen className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
                <h3 className="text-xl font-medium text-muted-foreground mb-2">
                  {tr("teacher.noStories.title")}
                </h3>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  {tr("teacher.noStories.desc")}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {lessons.map((story) => (
                  <Card
                    key={story.id}
                    className="hover:shadow-md transition-shadow flex flex-col overflow-hidden group"
                  >
                    <CardHeader className="bg-primary/5 pb-4 border-b">
                      <div className="flex justify-between items-start mb-2">
                        <Badge
                          variant="secondary"
                          className="bg-secondary/20 text-secondary-foreground hover:bg-secondary/30"
                        >
                          {story.storyType}
                        </Badge>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">
                            {new Date(story.createdAt).toLocaleDateString(locale)}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            onClick={() => handleDelete(story.id)}
                            disabled={deleteLessonMutation.isPending}
                            title={tr("teacher.deleteStory")}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                      <CardTitle className="text-xl line-clamp-1 text-primary">
                        {story.storyTitle}
                      </CardTitle>
                      <CardDescription className="line-clamp-2 mt-2">
                        {story.storySummary}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="py-4 flex-grow">
                      <div className="flex gap-2 text-sm">
                        <Badge variant="outline">{story.subject}</Badge>
                        <Badge variant="outline">{story.gradeLevel}</Badge>
                      </div>
                    </CardContent>
                    <CardFooter className="pt-0 pb-4 px-4 border-t bg-muted/10">
                      <Button
                        onClick={() => handleShare(story)}
                        className="w-full gap-2 mt-4 group-hover:bg-primary"
                      >
                        <Play className="w-4 h-4" />
                        {tr("teacher.runForStudents")}
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="scoreboard" className="mt-0">
            <Card>
              <CardHeader>
                <CardTitle>{tr("scoreboard.studentResults")}</CardTitle>
                <CardDescription>
                  {tr("scoreboard.desc")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScoreboardTable />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

function GraduationCapIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21.42 10.922a2 2 0 0 1-.01 3.138l-9.31 8.8a2 2 0 0 1-2.614-.015l-9.22-8.544a2 2 0 0 1-.01-3.138l9.22-8.544a2 2 0 0 1 2.614.015l9.31 8.8z" />
      <path d="M12 22V10" />
      <path d="M22 10 12 2" />
    </svg>
  );
}
