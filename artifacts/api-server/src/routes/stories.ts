import { Router } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { generateImageBuffer } from "@workspace/integrations-openai-ai-server/image";
import { db, lessonsTable } from "@workspace/db";
import { desc, eq } from "drizzle-orm";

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

const FALLBACK_STORY_AR = {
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
      successScene: {
        title: "صعود إلى السماء",
        narrativeText:
          "ترتفع القطرة بفرح في الهواء الدافئ، تلوّح للأمواج وهي تتحول إلى بخار خفيف يلمع تحت أشعة الشمس. لقد عرفت سرّ التبخر!",
        imagePrompt:
          "قطرة ماء مبتسمة ترتفع نحو السماء كبخار لامع فوق محيط هادئ، أشعة شمس ذهبية، أجواء بهجة",
      },
      correctiveScene: {
        title: "همسة من الشمس",
        narrativeText:
          "ابتسمت الشمس وقالت بلطف: انظري حولك، حرارتي تسحب القطرات الصغيرة نحو الأعلى وتحوّلها إلى بخار خفيف. هذا ما نسميه التبخر.",
        imagePrompt:
          "شمس مبتسمة ودودة فوق محيط، أسهم خفيفة من البخار ترتفع من الماء إلى السماء، ألوان دافئة",
        followUpQuestion: "ما الذي يجعل الماء يتحول إلى بخار؟",
        followUpChoices: [
          { id: "A", text: "حرارة الشمس" },
          { id: "B", text: "ظلام الليل" },
        ],
        followUpCorrectChoice: "A",
        followUpCorrectResponse: "أحسنت! حرارة الشمس هي التي تحوّل الماء إلى بخار.",
      },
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
      successScene: {
        title: "ولادة سحابة",
        narrativeText:
          "تتعانق القطرات الصغيرة معاً وتكوّن سحابة بيضاء ناعمة. تضحك القطرة فرحاً وهي تشاهد البخار يتحول أمامها إلى ماء.",
        imagePrompt:
          "سحابة بيضاء ناعمة في سماء زرقاء، قطرات ماء صغيرة لامعة تتعانق لتكوين السحابة، أجواء سحرية",
      },
      correctiveScene: {
        title: "درس الحارس اللطيف",
        narrativeText:
          "أمسك حارس السحاب بيد القطرة برفق وقال: عندما يبرد البخار، يعود إلى صورته السائلة كقطرات صغيرة. هذه العملية اسمها التكثف.",
        imagePrompt:
          "حارس سحاب لطيف يشير إلى قطرات بخار تتحول إلى قطرات ماء صغيرة في سماء مزرقّة باردة",
        followUpQuestion: "ماذا يحدث عندما يبرد بخار الماء؟",
        followUpChoices: [
          { id: "A", text: "يتحول إلى قطرات ماء" },
          { id: "B", text: "يصبح ناراً" },
        ],
        followUpCorrectChoice: "A",
        followUpCorrectResponse: "ممتاز! تبريد البخار يحوّله إلى قطرات ماء.",
      },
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
      successScene: {
        title: "رقصة المطر",
        narrativeText:
          "تنزلق القطرة من السحابة وترقص نحو الأرض مع آلاف القطرات الأخرى، تسقي الأشجار والأزهار وتكمل دورتها المباركة.",
        imagePrompt:
          "مطر لطيف يسقط على حقل أخضر مزهر، قطرات ماء لامعة، قوس قزح خفيف، أجواء مرحة",
      },
      correctiveScene: {
        title: "السحابة الثقيلة",
        narrativeText:
          "أصبحت السحابة ثقيلة جداً، فبدأت القطرات بالسقوط معاً كمطر ناعم. هذه العودة إلى الأرض اسمها التساقط، وبها تكتمل دورة المياه.",
        imagePrompt:
          "سحابة ممتلئة تطلق قطرات مطر ناعمة فوق أرض خضراء، سماء دافئة، إضاءة لطيفة",
        followUpQuestion: "كيف يعود الماء من السحاب إلى الأرض؟",
        followUpChoices: [
          { id: "A", text: "كمطر أو ثلج" },
          { id: "B", text: "كرياح فقط" },
        ],
        followUpCorrectChoice: "A",
        followUpCorrectResponse: "رائع! المطر والثلج هما من أشكال التساقط.",
      },
    },
  ],
};

const FALLBACK_STORY_EN = {
  storyTitle: "The Little Water Drop's Adventure",
  storySummary:
    "A tiny water drop travels through the water cycle and discovers how evaporation, condensation, and precipitation work.",
  scenes: [
    {
      title: "The Warm Ocean",
      description: "A water drop floats in the ocean as the sun blazes overhead.",
      dialogue: "The drop wonders: Why do I feel lighter the hotter the sun gets?",
      question: "What is happening to the water drop?",
      choices: [
        { id: "A", text: "It evaporates and turns into water vapor" },
        { id: "B", text: "It sinks to the bottom of the ocean" },
      ],
      correctChoice: "A",
      correctResponse: "Great job! The drop rises into the sky as invisible water vapor. The adventure begins!",
      wrongResponse:
        "The drop moves down, but notices the sun's heat pulling tiny droplets upward. It realizes that heat turns water into vapor.",
      hint: "The sun's heat causes evaporation.",
      conceptTested: "Evaporation",
      successScene: {
        title: "Rising to the Sky",
        narrativeText:
          "The drop soars joyfully into the warm air, waving goodbye to the waves as it becomes a glittering mist beneath the golden sun. The secret of evaporation is revealed!",
        imagePrompt:
          "A cheerful water droplet rising into the sky as shimmering vapor above a calm ocean, golden sunrays, joyful atmosphere",
      },
      correctiveScene: {
        title: "A Whisper from the Sun",
        narrativeText:
          "The sun smiled gently and said: Look around you — my heat pulls tiny droplets upward and turns them into light vapor. We call this evaporation.",
        imagePrompt:
          "A friendly smiling sun above an ocean, light steam arrows rising from the water into the sky, warm colors, educational illustration",
        followUpQuestion: "What causes water to turn into vapor?",
        followUpChoices: [
          { id: "A", text: "The sun's heat" },
          { id: "B", text: "The darkness of night" },
        ],
        followUpCorrectChoice: "A",
        followUpCorrectResponse: "Correct! The sun's heat is what turns liquid water into vapor.",
      },
    },
    {
      title: "The Cloud Castle",
      description: "The drop reaches the cold sky and joins other tiny water droplets.",
      dialogue: "The cloud guardian asks: What happens when water vapor cools down?",
      question: "What is the name of this process?",
      choices: [
        { id: "A", text: "Condensation" },
        { id: "B", text: "Melting" },
      ],
      correctChoice: "A",
      correctResponse: "Excellent! The drop joins others and forms a beautiful fluffy cloud.",
      wrongResponse:
        "The drop looks around and sees water vapor turning into tiny liquid droplets. The guardian explains that this is condensation.",
      hint: "Cooling water vapor forms liquid droplets.",
      conceptTested: "Condensation",
      successScene: {
        title: "A Cloud is Born",
        narrativeText:
          "The tiny droplets embrace one another and form a soft white cloud. The drop laughs with joy as it watches the vapor become water right before its eyes.",
        imagePrompt:
          "A fluffy white cloud forming in a blue sky, tiny glowing droplets joining together, magical atmosphere, cheerful illustration",
      },
      correctiveScene: {
        title: "The Guardian's Gentle Lesson",
        narrativeText:
          "The cloud guardian took the drop's hand gently and said: When vapor cools down, it returns to its liquid form as tiny droplets. This process is called condensation.",
        imagePrompt:
          "A gentle cloud guardian pointing at water vapor turning into tiny droplets in a cool blue sky, educational illustration",
        followUpQuestion: "What happens when water vapor cools down?",
        followUpChoices: [
          { id: "A", text: "It turns into liquid water droplets" },
          { id: "B", text: "It becomes fire" },
        ],
        followUpCorrectChoice: "A",
        followUpCorrectResponse: "Excellent! Cooling vapor turns it into liquid water droplets.",
      },
    },
    {
      title: "Return to Earth",
      description: "The cloud grows heavy and the drop prepares to fall back to earth.",
      dialogue: "The drop wonders: How does water get back from the cloud to the ground?",
      question: "What happens when a cloud becomes too heavy with water?",
      choices: [
        { id: "A", text: "The water falls as rain or snow" },
        { id: "B", text: "The water disappears forever" },
      ],
      correctChoice: "A",
      correctResponse: "Amazing! The drop falls as rain and returns to earth, completing the water cycle.",
      wrongResponse:
        "The drop waits, but the cloud grows heavier until droplets start to fall as rain. It learns that water returns through precipitation.",
      hint: "Rain, snow, and hail are all forms of precipitation.",
      conceptTested: "Precipitation",
      successScene: {
        title: "The Rain Dance",
        narrativeText:
          "The drop slides from the cloud and dances toward the earth with thousands of others, watering trees and flowers as it completes its wonderful cycle.",
        imagePrompt:
          "Gentle rain falling on a green blossoming field, glistening water droplets, soft rainbow, joyful atmosphere",
      },
      correctiveScene: {
        title: "The Heavy Cloud",
        narrativeText:
          "The cloud became too heavy, and the droplets started falling together as gentle rain. This return to earth is called precipitation, and with it the water cycle is complete.",
        imagePrompt:
          "A full cloud releasing gentle raindrops over a green landscape, warm sky, soft lighting, educational illustration",
        followUpQuestion: "How does water return from the clouds to the ground?",
        followUpChoices: [
          { id: "A", text: "As rain or snow" },
          { id: "B", text: "As wind only" },
        ],
        followUpCorrectChoice: "A",
        followUpCorrectResponse: "Great! Rain and snow are both forms of precipitation.",
      },
    },
  ],
};

function buildImagePrompt(
  sceneDescription: string,
  storyType: string,
  dialogue?: string,
  language: string = "ar",
): string {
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

  const culturalRules =
    language === "ar"
      ? `STRICT CONTENT RULES (Saudi conservative standards, suitable for children under 12):
- Female characters MUST wear full hijab and abaya at all times
- Male characters wear traditional thobe or modest conservative clothing
- Arabic/Middle Eastern appearance for all characters
- NO violence, blood, or weapons of any kind
- NO dark, scary, or disturbing themes
- Bright, cheerful, educational atmosphere
- No written text or letters anywhere in the image
- Each panel shows a different moment of the same scene in sequence`
      : `STRICT CONTENT RULES (suitable for children under 12):
- Characters wear culturally neutral, modern, modest clothing appropriate for the scene
- Diverse and inclusive character appearances
- NO violence, blood, or weapons of any kind
- NO dark, scary, or disturbing themes
- Bright, cheerful, educational atmosphere
- No written text or letters anywhere in the image
- Each panel shows a different moment of the same scene in sequence`;

  return `Create 3 sequential comic panels side by side in a 16:9 horizontal layout showing this scene: ${sceneDescription}.

Art style: ${style}.

${dialogueLine}

${culturalRules}`;
}

interface SuccessSceneData {
  title: string;
  narrativeText: string;
  imagePrompt: string;
  imageUrl?: string;
}

interface CorrectiveSceneData {
  title: string;
  narrativeText: string;
  imagePrompt: string;
  followUpQuestion: string;
  followUpChoices: { id: string; text: string }[];
  followUpCorrectChoice: string;
  followUpCorrectResponse: string;
  imageUrl?: string;
}

interface SceneData {
  title: string;
  description: string;
  dialogue: string;
  question: string;
  choices: { id: string; text: string }[];
  correctChoice: string;
  correctResponse: string;
  wrongResponse: string;
  hint: string;
  conceptTested: string;
  imageUrl?: string;
  successScene: SuccessSceneData;
  correctiveScene: CorrectiveSceneData;
}

function validateScene(s: unknown): s is SceneData {
  if (!s || typeof s !== "object") return false;
  const obj = s as Record<string, unknown>;
  const ss = obj.successScene as Record<string, unknown> | undefined;
  const cs = obj.correctiveScene as Record<string, unknown> | undefined;
  return (
    typeof obj.title === "string" &&
    typeof obj.description === "string" &&
    typeof obj.dialogue === "string" &&
    typeof obj.question === "string" &&
    Array.isArray(obj.choices) &&
    typeof obj.correctChoice === "string" &&
    typeof obj.correctResponse === "string" &&
    typeof obj.wrongResponse === "string" &&
    typeof obj.hint === "string" &&
    typeof obj.conceptTested === "string" &&
    !!ss &&
    typeof ss.title === "string" &&
    typeof ss.narrativeText === "string" &&
    typeof ss.imagePrompt === "string" &&
    !!cs &&
    typeof cs.title === "string" &&
    typeof cs.narrativeText === "string" &&
    typeof cs.imagePrompt === "string" &&
    typeof cs.followUpQuestion === "string" &&
    Array.isArray(cs.followUpChoices) &&
    typeof cs.followUpCorrectChoice === "string" &&
    typeof cs.followUpCorrectResponse === "string"
  );
}

async function renderSceneImage(prompt: string, storyType: string, language: string = "ar"): Promise<string> {
  try {
    const fullPrompt = buildImagePrompt(prompt, storyType, undefined, language);
    const buffer = await generateImageBuffer(fullPrompt, "1536x1024");
    return `data:image/png;base64,${buffer.toString("base64")}`;
  } catch (err) {
    console.error("Follow-up image generation failed:", err);
    return PLACEHOLDER_IMAGE_URL;
  }
}

async function attachFollowupImages(scenes: SceneData[], storyType: string, language: string = "ar"): Promise<void> {
  const tasks: Promise<void>[] = [];
  scenes.forEach((scene) => {
    if (!scene.successScene.imageUrl) {
      tasks.push(
        renderSceneImage(scene.successScene.imagePrompt, storyType, language).then((url) => {
          scene.successScene.imageUrl = url;
        }),
      );
    }
    if (!scene.correctiveScene.imageUrl) {
      tasks.push(
        renderSceneImage(scene.correctiveScene.imagePrompt, storyType, language).then((url) => {
          scene.correctiveScene.imageUrl = url;
        }),
      );
    }
  });
  await Promise.all(tasks);
}

function buildArabicPrompt(
  subject: string,
  gradeLevel: string,
  learningObjective: string,
  storyType: string,
  lessonContent: string,
): string {
  return `أنت مصمم قصص تعليمية متخصص.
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
- successScene: مشهد قصير يلعب بعد الإجابة الصحيحة، يحتفل بالمفهوم ويعزّزه قصصياً (يحتوي على title و narrativeText و imagePrompt)
- correctiveScene: مشهد يلعب بعد الإجابة الخاطئة، يكمل القصة ويشرح المفهوم بلطف، ثم يطرح سؤال متابعة أبسط على نفس المفهوم (يحتوي على title و narrativeText و imagePrompt و followUpQuestion و followUpChoices [خياران A و B] و followUpCorrectChoice و followUpCorrectResponse)

مهم جداً:
- اكتب كل شيء باللغة العربية
- لا تقل "إجابة خاطئة" - بدلاً من ذلك اصنع مسار تصحيحي قصصي
- imagePrompt يجب أن يكون وصفاً بصرياً قصيراً للمشهد بأسلوب مرح ومناسب للأطفال (سيُستخدم لتوليد الصورة)
- successScene يجب أن يحتفل بالنجاح وليس مجرد تكرار للسؤال
- correctiveScene يجب أن يشرح المفهوم برفق ثم يطرح سؤالاً أسهل على نفس المفهوم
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
      "conceptTested": "",
      "successScene": {
        "title": "",
        "narrativeText": "",
        "imagePrompt": ""
      },
      "correctiveScene": {
        "title": "",
        "narrativeText": "",
        "imagePrompt": "",
        "followUpQuestion": "",
        "followUpChoices": [{"id": "A", "text": ""}, {"id": "B", "text": ""}],
        "followUpCorrectChoice": "A",
        "followUpCorrectResponse": ""
      }
    }
  ]
}`;
}

function buildEnglishPrompt(
  subject: string,
  gradeLevel: string,
  learningObjective: string,
  storyType: string,
  lessonContent: string,
): string {
  return `You are a specialized educational story designer.
Create a short interactive educational story for students in English.

Inputs:
Subject: ${subject}
Grade Level: ${gradeLevel}
Learning Objective: ${learningObjective}
Story Type: ${storyType}
Lesson Content: ${lessonContent}

Create exactly 3 scenes. Each scene must include:
- title: Scene title
- description: Scene description
- dialogue: Character dialogue
- question: The question posed to the student
- choices: Two choices (A and B)
- correctChoice: The correct choice (A or B)
- correctResponse: Story response for correct answer (positive and encouraging)
- wrongResponse: A corrective narrative path for wrong answers — do NOT say "wrong answer", instead craft a story path that naturally helps the student understand the concept
- hint: An educational hint
- conceptTested: The concept being tested
- successScene: A short scene played after a correct answer, celebrating and reinforcing the concept in the story (contains title, narrativeText, imagePrompt)
- correctiveScene: A scene played after a wrong answer, continuing the story and gently explaining the concept, then posing a simpler follow-up question on the same concept (contains title, narrativeText, imagePrompt, followUpQuestion, followUpChoices [two choices A and B], followUpCorrectChoice, followUpCorrectResponse)

Important:
- Write everything in English
- Do NOT say "wrong answer" — craft a corrective story path instead
- imagePrompt must be a short visual description of the scene in a fun, child-friendly style (it will be used for image generation)
- successScene must celebrate success, not merely repeat the question
- correctiveScene must gently explain the concept then pose an easier question on the same concept
- Return valid JSON only with this structure:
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
      "conceptTested": "",
      "successScene": {
        "title": "",
        "narrativeText": "",
        "imagePrompt": ""
      },
      "correctiveScene": {
        "title": "",
        "narrativeText": "",
        "imagePrompt": "",
        "followUpQuestion": "",
        "followUpChoices": [{"id": "A", "text": ""}, {"id": "B", "text": ""}],
        "followUpCorrectChoice": "A",
        "followUpCorrectResponse": ""
      }
    }
  ]
}`;
}

async function generateStory(req: { body: Record<string, string> }, res: { json: (data: unknown) => void }) {
  const { subject, gradeLevel, learningObjective, storyType, lessonContent } = req.body;
  const language = req.body.language === "en" ? "en" : "ar";

  try {
    const prompt =
      language === "en"
        ? buildEnglishPrompt(subject, gradeLevel, learningObjective, storyType, lessonContent)
        : buildArabicPrompt(subject, gradeLevel, learningObjective, storyType, lessonContent);

    const systemMessage =
      language === "en"
        ? "You are an educational story designer. Return valid JSON only with no additional text."
        : "أنت مصمم قصص تعليمية. أعِد JSON صالحاً فقط بدون أي نص إضافي.";

    const completion = await openai.chat.completions.create({
      model: "gpt-5.4",
      max_completion_tokens: 4096,
      messages: [
        {
          role: "system",
          content: systemMessage,
        },
        { role: "user", content: prompt },
      ],
    });

    const rawContent = completion.choices[0]?.message?.content ?? "";

    const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No valid JSON in response");

    const storyData = JSON.parse(jsonMatch[0]);
    if (!Array.isArray(storyData.scenes) || !storyData.scenes.every(validateScene)) {
      throw new Error("AI response missing required successScene/correctiveScene fields");
    }

    const scenes = storyData.scenes as SceneData[];
    await attachFollowupImages(scenes, storyType, language);

    res.json({
      storyTitle: storyData.storyTitle,
      storySummary: storyData.storySummary,
      storyType,
      subject,
      gradeLevel,
      scenes,
      isFallback: false,
    });
  } catch (err) {
    console.error("Story generation failed, using fallback:", err);
    const fallback = JSON.parse(
      JSON.stringify(language === "en" ? FALLBACK_STORY_EN : FALLBACK_STORY_AR),
    ) as typeof FALLBACK_STORY_AR;
    await attachFollowupImages(fallback.scenes as SceneData[], storyType, language);
    res.json({
      ...fallback,
      storyType,
      subject,
      gradeLevel,
      isFallback: true,
    });
  }
}

async function generateSceneImage(
  req: { body: Record<string, string> },
  res: {
    json: (data: unknown) => void;
    status: (code: number) => { json: (data: unknown) => void };
  },
) {
  const { sceneDescription, storyType, dialogue } = req.body;
  const language = req.body.language === "en" ? "en" : "ar";

  try {
    const imagePrompt = buildImagePrompt(sceneDescription, storyType, dialogue || undefined, language);
    const imageBuffer = await generateImageBuffer(imagePrompt, "1536x1024");
    const imageUrl = `data:image/png;base64,${imageBuffer.toString("base64")}`;
    res.json({ imageUrl });
  } catch (err) {
    console.error("Scene image generation failed:", err);
    res.json({ imageUrl: PLACEHOLDER_IMAGE_URL });
  }
}

// ── Story generation endpoints ──────────────────────────────────────────────

// Primary endpoint as per OpenAPI spec
router.post("/stories/generate", async (req, res) => {
  const { subject, gradeLevel, learningObjective, storyType, lessonContent } = req.body;
  if (!subject || !gradeLevel || !learningObjective || !storyType || !lessonContent) {
    res.status(400).json({ error: "All fields are required" });
    return;
  }
  await generateStory(req, res);
});

// Scene image endpoint — called per-scene after story is loaded
router.post("/stories/scene-image", async (req, res) => {
  const { sceneDescription, storyType } = req.body;
  if (!sceneDescription || !storyType) {
    res.status(400).json({ error: "sceneDescription and storyType are required" });
    return;
  }
  await generateSceneImage(req, res);
});

// Compatibility alias
router.post("/generate-story", async (req, res) => {
  const { subject, gradeLevel, learningObjective, storyType, lessonContent } = req.body;
  if (!subject || !gradeLevel || !learningObjective || !storyType || !lessonContent) {
    res.status(400).json({ error: "All fields are required" });
    return;
  }
  await generateStory(req, res);
});

// ── Lesson persistence endpoints ────────────────────────────────────────────

// GET /stories — list all saved lessons, newest first
router.get("/stories", async (_req, res) => {
  try {
    const lessons = await db
      .select()
      .from(lessonsTable)
      .orderBy(desc(lessonsTable.createdAt));

    // Reshape DB row → LessonRecord (matches GeneratedStory shape + id + createdAt)
    const records = lessons.map((row) => ({
      id: row.id,
      storyTitle: row.storyTitle,
      storySummary: row.storySummary,
      storyType: row.storyType,
      subject: row.subject,
      gradeLevel: row.gradeLevel,
      scenes: row.scenes,
      isFallback: row.isFallback,
      createdAt: row.createdAt.toISOString(),
    }));

    res.json(records);
  } catch (err) {
    console.error("Failed to list lessons:", err);
    res.status(500).json({ error: "فشل تحميل القصص" });
  }
});

// POST /stories — persist a generated story
router.post("/stories", async (req, res) => {
  const { storyTitle, storySummary, storyType, subject, gradeLevel, scenes, isFallback } =
    req.body;

  if (!storyTitle || !storySummary || !storyType || !subject || !gradeLevel || !scenes) {
    res.status(400).json({ error: "بيانات القصة غير مكتملة" });
    return;
  }

  try {
    const [inserted] = await db
      .insert(lessonsTable)
      .values({
        storyTitle,
        storySummary,
        storyType,
        subject,
        gradeLevel,
        scenes,
        isFallback: isFallback ?? false,
      })
      .returning();

    res.status(201).json({
      id: inserted.id,
      storyTitle: inserted.storyTitle,
      storySummary: inserted.storySummary,
      storyType: inserted.storyType,
      subject: inserted.subject,
      gradeLevel: inserted.gradeLevel,
      scenes: inserted.scenes,
      isFallback: inserted.isFallback,
      createdAt: inserted.createdAt.toISOString(),
    });
  } catch (err) {
    console.error("Failed to save lesson:", err);
    res.status(500).json({ error: "فشل حفظ القصة" });
  }
});

// DELETE /stories/:id — remove a lesson by UUID
router.delete("/stories/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const deleted = await db
      .delete(lessonsTable)
      .where(eq(lessonsTable.id, id))
      .returning({ id: lessonsTable.id });

    if (deleted.length === 0) {
      res.status(404).json({ error: "القصة غير موجودة" });
      return;
    }

    res.json({ success: true });
  } catch (err) {
    console.error("Failed to delete lesson:", err);
    res.status(500).json({ error: "فشل حذف القصة" });
  }
});

export default router;
