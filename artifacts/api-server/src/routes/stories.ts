import { Router } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { generateImageBuffer } from "@workspace/integrations-openai-ai-server/image";

const router = Router();

const PLACEHOLDER_IMAGE_SVG = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="1024" viewBox="0 0 1536 1024">
    <rect width="1536" height="1024" fill="#1e293b"/>
    <rect x="10" y="10" width="496" height="1004" rx="12" fill="#0f172a" stroke="#334155" stroke-width="2"/>
    <rect x="520" y="10" width="496" height="1004" rx="12" fill="#0f172a" stroke="#334155" stroke-width="2"/>
    <rect x="1030" y="10" width="496" height="1004" rx="12" fill="#0f172a" stroke="#334155" stroke-width="2"/>
    <text x="258" y="512" font-family="serif" font-size="48" fill="#475569" text-anchor="middle">١</text>
    <text x="768" y="512" font-family="serif" font-size="48" fill="#475569" text-anchor="middle">٢</text>
    <text x="1278" y="512" font-family="serif" font-size="48" fill="#475569" text-anchor="middle">٣</text>
  </svg>`,
  "utf-8",
);
const PLACEHOLDER_IMAGE_URL = `data:image/svg+xml;base64,${PLACEHOLDER_IMAGE_SVG.toString("base64")}`;

const FALLBACK_STORY = {
  storyTitle: "مغامرة قطرة الماء الصغيرة",
  storySummary:
    "قطرة ماء صغيرة تسافر عبر دورة المياه وتتعلم كيف تعمل التبخر والتكثف والتساقط.",
  scenes: [
    {
      title: "المحيط الدافئ",
      description: "تطفو قطرة الماء في المحيط بينما تسطع الشمس بقوة من فوق.",
      dialogue: "تسأل القطرة: لماذا أشعر بأنني أصبحت أخف وزناً كلما زاد سخونة الشمس؟",
      question: "ماذا يحدث للقطرة؟",
      choices: [
        { id: "A", text: "تتبخر القطرة وتتحول إلى بخار ماء" },
        { id: "B", text: "تغرق القطرة في أعماق المحيط" },
      ],
      correctChoice: "A",
      correctResponse: "أحسنت! ترتفع القطرة إلى السماء كبخار ماء غير مرئي. تبدأ المغامرة!",
      wrongResponse:
        "تنزل القطرة للأسفل، لكنها تلاحظ أن حرارة الشمس تسحب قطرات صغيرة نحو الأعلى. تدرك أن الحرارة تحول الماء إلى بخار.",
      hint: "حرارة الشمس تسبب التبخر.",
      conceptTested: "التبخر",
    },
    {
      title: "قصر السحاب",
      description: "تصل القطرة إلى السماء الباردة وتنضم إلى قطرات ماء صغيرة أخرى.",
      dialogue: "يقول حارس السحاب: ماذا يحدث عندما يبرد بخار الماء؟",
      question: "ما اسم هذه العملية؟",
      choices: [
        { id: "A", text: "التكثف" },
        { id: "B", text: "الذوبان" },
      ],
      correctChoice: "A",
      correctResponse: "ممتاز! تنضم القطرة إلى قطرات أخرى وتكوّن سحابة رقيقة جميلة.",
      wrongResponse:
        "تنظر القطرة حولها وترى بخار الماء يتحول إلى قطرات سائلة صغيرة. يشرح الحارس أن هذا هو التكثف.",
      hint: "تبريد بخار الماء يكوّن قطرات سائلة.",
      conceptTested: "التكثف",
    },
    {
      title: "العودة إلى الأرض",
      description: "تثقل السحابة وتستعد القطرة للعودة إلى الأرض.",
      dialogue: "تتساءل القطرة: كيف تعود قطرات الماء من السحاب إلى الأرض؟",
      question: "ماذا يحدث عندما تثقل السحابة بالماء؟",
      choices: [
        { id: "A", text: "يسقط الماء كأمطار أو تساقط" },
        { id: "B", text: "يختفي الماء إلى الأبد" },
      ],
      correctChoice: "A",
      correctResponse: "رائع! تسقط القطرة كمطر وتعود إلى الأرض مكملةً دورة المياه.",
      wrongResponse:
        "تنتظر القطرة، لكن السحابة تزداد ثقلاً حتى تبدأ القطرات بالسقوط كمطر. تتعلم أن الماء يعود عبر التساقط.",
      hint: "المطر والثلج والبَرَد أشكال من التساقط.",
      conceptTested: "التساقط",
    },
  ],
};

function buildImagePrompt(sceneDescription: string, storyType: string, dialogue?: string): string {
  const styleMap: Record<string, string> = {
    Fantasy: "cinematic fantasy concept art with vivid colors and magical atmosphere",
    "Sci-Fi": "cinematic science fiction concept art with vivid neon colors and futuristic setting",
    Crime: "noir-style dramatic illustration with deep shadows and cool blue tones",
    Investigation: "noir-style investigative scene with dramatic shadows and cool tones",
    "Dream World": "surreal soft-lit dreamlike illustration with fluid shapes and pastel colors",
    Anime: "clean anime art style with expressive characters and bright colors",
  };
  const style =
    styleMap[storyType] ||
    "Western comic book art style with bold ink lines and dramatic shading, Marvel/DC inspired";

  const dialogueLine = dialogue
    ? `The main character is speaking. Include one large comic speech bubble with a tail in the lower-center area of the final panel. The bubble must be white with a thick black border, rounded corners, and completely empty inside (no text, no letters, no words — leave the interior blank white for text overlay).`
    : `No speech bubbles or text in any panel.`;

  return `Create 3 sequential comic panels side by side in a 16:9 horizontal layout showing this scene: ${sceneDescription}.

Art style: ${style}.

${dialogueLine}

STRICT CONTENT RULES (Saudi conservative standards, suitable for children under 12):
- Female characters MUST wear full hijab and abaya at all times
- Male characters wear traditional thobe or modest conservative clothing
- Arabic/Middle Eastern appearance for all characters
- NO violence, blood, or weapons of any kind
- NO dark, scary, or disturbing themes
- Bright, cheerful, educational atmosphere
- No written text or letters anywhere in the image
- Each panel shows a different moment of the same scene in sequence`;
}

async function generateStory(req: { body: Record<string, string> }, res: { json: (data: unknown) => void }) {
  const { subject, gradeLevel, learningObjective, storyType, lessonContent } = req.body;

  try {
    const prompt = `أنت مصمم قصص تعليمية متخصص.
أنشئ قصة تفاعلية تعليمية قصيرة للطلاب باللغة العربية.

المدخلات:
المادة: ${subject}
المرحلة الدراسية: ${gradeLevel}
الهدف التعليمي: ${learningObjective}
نوع القصة: ${storyType}
محتوى الدرس: ${lessonContent}

أنشئ بالضبط 3 مشاهد. كل مشهد يجب أن يتضمن:
- title: عنوان المشهد
- description: وصف المشهد
- dialogue: حوار الشخصية
- question: السؤال المطروح
- choices: خياران (A و B)
- correctChoice: الخيار الصحيح (A أو B)
- correctResponse: رد القصة عند الإجابة الصحيحة (إيجابي ومشجع)
- wrongResponse: مسار تصحيحي للإجابة الخاطئة - لا تقل "خطأ"، بدلاً من ذلك اصنع مساراً قصصياً يساعد الطالب على فهم المفهوم بشكل طبيعي
- hint: تلميح تعليمي
- conceptTested: المفهوم المختبَر

مهم جداً:
- اكتب كل شيء باللغة العربية
- لا تقل "إجابة خاطئة" - بدلاً من ذلك اصنع مسار تصحيحي قصصي
- أعِد JSON صالحاً فقط بهذا الهيكل:
{
  "storyTitle": "",
  "storySummary": "",
  "scenes": [
    {
      "title": "",
      "description": "",
      "dialogue": "",
      "question": "",
      "choices": [{"id": "A", "text": ""}, {"id": "B", "text": ""}],
      "correctChoice": "A",
      "correctResponse": "",
      "wrongResponse": "",
      "hint": "",
      "conceptTested": ""
    }
  ]
}`;

    const completion = await openai.chat.completions.create({
      model: "gpt-5.4",
      max_completion_tokens: 4096,
      messages: [
        {
          role: "system",
          content: "أنت مصمم قصص تعليمية. أعِد JSON صالحاً فقط بدون أي نص إضافي.",
        },
        { role: "user", content: prompt },
      ],
    });

    const rawContent = completion.choices[0]?.message?.content ?? "";

    const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No valid JSON in response");

    const storyData = JSON.parse(jsonMatch[0]);

    res.json({
      storyTitle: storyData.storyTitle,
      storySummary: storyData.storySummary,
      storyType,
      subject,
      gradeLevel,
      scenes: storyData.scenes,
      isFallback: false,
    });
  } catch (err) {
    console.error("Story generation failed, using fallback:", err);
    res.json({
      ...FALLBACK_STORY,
      storyType,
      subject,
      gradeLevel,
      isFallback: true,
    });
  }
}

async function generateSceneImage(
  req: { body: Record<string, string> },
  res: { json: (data: unknown) => void; status: (code: number) => { json: (data: unknown) => void } },
) {
  const { sceneDescription, storyType, dialogue } = req.body;

  try {
    const imagePrompt = buildImagePrompt(sceneDescription, storyType, dialogue || undefined);
    const imageBuffer = await generateImageBuffer(imagePrompt, "1536x1024");
    const imageUrl = `data:image/png;base64,${imageBuffer.toString("base64")}`;
    res.json({ imageUrl });
  } catch (err) {
    console.error("Scene image generation failed:", err);
    res.json({ imageUrl: PLACEHOLDER_IMAGE_URL });
  }
}

// Primary endpoint as per OpenAPI spec
router.post("/stories/generate", async (req, res) => {
  const { subject, gradeLevel, learningObjective, storyType, lessonContent } = req.body;
  if (!subject || !gradeLevel || !learningObjective || !storyType || !lessonContent) {
    res.status(400).json({ error: "جميع الحقول مطلوبة" });
    return;
  }
  await generateStory(req, res);
});

// Scene image endpoint — called per-scene after story is loaded
router.post("/stories/scene-image", async (req, res) => {
  const { sceneDescription, storyType } = req.body;
  if (!sceneDescription || !storyType) {
    res.status(400).json({ error: "sceneDescription و storyType مطلوبان" });
    return;
  }
  await generateSceneImage(req, res);
});

// Compatibility alias
router.post("/generate-story", async (req, res) => {
  const { subject, gradeLevel, learningObjective, storyType, lessonContent } = req.body;
  if (!subject || !gradeLevel || !learningObjective || !storyType || !lessonContent) {
    res.status(400).json({ error: "جميع الحقول مطلوبة" });
    return;
  }
  await generateStory(req, res);
});

export default router;
