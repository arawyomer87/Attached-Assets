export type Language = "ar" | "en";

type TranslationMap = Record<string, { ar: string; en: string }>;

export const t: TranslationMap = {
  // Landing page
  "landing.subtitle": {
    ar: "منصة تعليمية تحول الدروس إلى قصص تفاعلية مشوقة",
    en: "An educational platform that transforms lessons into engaging interactive stories",
  },
  "landing.teacher.title": { ar: "بوابة المعلم", en: "Teacher Portal" },
  "landing.teacher.desc": {
    ar: "صمم قصصاً تعليمية وتتبع تقدم طلابك",
    en: "Design educational stories and track your students' progress",
  },
  "landing.student.title": { ar: "بوابة الطالب", en: "Student Portal" },
  "landing.student.desc": {
    ar: "ادخل عالم القصة وابدأ مغامرتك التعليمية",
    en: "Enter the story world and begin your educational adventure",
  },

  // Common
  "common.back": { ar: "العودة للرئيسية", en: "Back to Home" },
  "common.close": { ar: "إغلاق", en: "Close" },
  "common.continue": { ar: "متابعة", en: "Continue" },
  "common.results": { ar: "النتائج", en: "Results" },

  // Teacher portal
  "teacher.header": { ar: "بوابة المعلم", en: "Teacher Portal" },
  "teacher.dashboard": { ar: "لوحة التحكم", en: "Dashboard" },
  "teacher.newStory": { ar: "إنشاء قصة جديدة", en: "Create New Story" },
  "teacher.generateTitle": {
    ar: "توليد قصة تفاعلية جديدة",
    en: "Generate New Interactive Story",
  },
  "teacher.tab.stories": { ar: "قصصي", en: "My Stories" },
  "teacher.tab.scoreboard": { ar: "لوحة النتائج", en: "Scoreboard" },
  "teacher.noStories.title": { ar: "لا توجد قصص بعد", en: "No stories yet" },
  "teacher.noStories.desc": {
    ar: "قم بإنشاء أول قصة تفاعلية لطلابك لبدء رحلة التعلم.",
    en: "Create your first interactive story for students to begin the learning journey.",
  },
  "teacher.scenes": { ar: "المشاهد", en: "Scenes" },
  "teacher.shareWithStudents": {
    ar: "مشاركة مع الطلاب",
    en: "Share with Students",
  },
  "teacher.runForStudents": { ar: "تشغيل للطلاب", en: "Launch for Students" },
  "teacher.generating": { ar: "جاري التوليد...", en: "Generating..." },
  "teacher.generate": { ar: "توليد القصة التفاعلية", en: "Generate Story" },
  "teacher.generatedSuccess": { ar: "تم الإنشاء بنجاح", en: "Story Created!" },
  "teacher.generatedDesc": {
    ar: "تم توليد القصة التفاعلية. جاري تحميل الصور...",
    en: "The interactive story has been generated. Loading images...",
  },
  "teacher.error": { ar: "خطأ", en: "Error" },
  "teacher.errorDesc": {
    ar: "حدث خطأ أثناء توليد القصة",
    en: "An error occurred while generating the story",
  },

  // Form fields
  "form.subject": { ar: "المادة", en: "Subject" },
  "form.subject.placeholder": {
    ar: "مثال: العلوم، الرياضيات...",
    en: "e.g. Science, Math...",
  },
  "form.subject.error": {
    ar: "يرجى إدخال المادة",
    en: "Please enter the subject",
  },
  "form.gradeLevel": { ar: "المرحلة الدراسية", en: "Grade Level" },
  "form.gradeLevel.placeholder": { ar: "اختر المرحلة", en: "Select grade" },
  "form.gradeLevel.error": {
    ar: "يرجى اختيار المرحلة الدراسية",
    en: "Please select the grade level",
  },
  "form.objective": { ar: "الهدف التعليمي", en: "Learning Objective" },
  "form.objective.placeholder": {
    ar: "ماذا سيتعلم الطالب من هذه القصة؟",
    en: "What will students learn from this story?",
  },
  "form.objective.error": {
    ar: "يرجى إدخال الهدف التعليمي",
    en: "Please enter the learning objective",
  },
  "form.storyType": { ar: "نوع القصة", en: "Story Type" },
  "form.storyType.placeholder": { ar: "اختر النوع", en: "Select type" },
  "form.lessonContent": { ar: "محتوى الدرس", en: "Lesson Content" },
  "form.lessonContent.placeholder": {
    ar: "اكتب المفاهيم، المعادلات، أو المعلومات التي يجب أن تتضمنها القصة...",
    en: "Write the concepts, equations, or information the story should cover...",
  },
  "form.lessonContent.error": {
    ar: "يرجى إدخال محتوى الدرس",
    en: "Please enter the lesson content",
  },

  // Story types
  "storyType.Fantasy": { ar: "خيالي", en: "Fantasy" },
  "storyType.Sci-Fi": { ar: "خيال علمي", en: "Sci-Fi" },
  "storyType.Crime": { ar: "جريمة", en: "Crime" },
  "storyType.Investigation": { ar: "تحقيق", en: "Investigation" },
  "storyType.DreamWorld": { ar: "عالم الأحلام", en: "Dream World" },
  "storyType.Anime": { ar: "أنيمي", en: "Anime" },

  // Grade levels
  "grade.1": { ar: "الصف الأول", en: "Grade 1" },
  "grade.2": { ar: "الصف الثاني", en: "Grade 2" },
  "grade.3": { ar: "الصف الثالث", en: "Grade 3" },
  "grade.4": { ar: "الصف الرابع", en: "Grade 4" },
  "grade.5": { ar: "الصف الخامس", en: "Grade 5" },
  "grade.6": { ar: "الصف السادس", en: "Grade 6" },
  "grade.7": { ar: "الصف السابع", en: "Grade 7" },
  "grade.8": { ar: "الصف الثامن", en: "Grade 8" },
  "grade.9": { ar: "الصف التاسع", en: "Grade 9" },
  "grade.10": { ar: "الصف العاشر", en: "Grade 10" },
  "grade.11": { ar: "الصف الحادي عشر", en: "Grade 11" },
  "grade.12": { ar: "الصف الثاني عشر", en: "Grade 12" },

  // Scoreboard
  "scoreboard.title": { ar: "لوحة النتائج والشرف", en: "Scoreboard" },
  "scoreboard.studentResults": { ar: "نتائج الطلاب", en: "Student Results" },
  "scoreboard.desc": {
    ar: "تتبع أداء وتقدم طلابك في القصص التعليمية",
    en: "Track your students' performance and progress in educational stories",
  },
  "scoreboard.backToTeacher": { ar: "بوابة المعلم", en: "Teacher Portal" },
  "scoreboard.noResults": {
    ar: "لا توجد نتائج بعد",
    en: "No results yet",
  },
  "scoreboard.noResults.desc": {
    ar: "ستظهر نتائج الطلاب هنا بعد إكمالهم للقصص.",
    en: "Student results will appear here after they complete stories.",
  },
  "scoreboard.col.rank": { ar: "الرتبة", en: "Rank" },
  "scoreboard.col.name": { ar: "الاسم", en: "Name" },
  "scoreboard.col.story": { ar: "القصة", en: "Story" },
  "scoreboard.col.score": { ar: "النتيجة", en: "Score" },
  "scoreboard.col.correct": { ar: "صحيحة", en: "Correct" },
  "scoreboard.col.corrective": { ar: "مسارات تصحيحية", en: "Corrective Paths" },
  "scoreboard.col.date": { ar: "التاريخ", en: "Date" },

  // Student portal
  "student.noStory.title": {
    ar: "لا توجد قصة متاحة",
    en: "No Story Available",
  },
  "student.legacyStory.title": {
    ar: "هذه القصة بحاجة إلى تحديث",
    en: "This Story Needs an Update",
  },
  "student.noStory.desc": {
    ar: "يرجى من المعلم إنشاء وتفعيل قصة من بوابة المعلم أولاً.",
    en: "Please ask the teacher to create and activate a story from the Teacher Portal first.",
  },
  "student.legacyStory.desc": {
    ar: "تم تحديث التطبيق ليعرض مشاهد متابعة بعد كل إجابة. يرجى من المعلم إعادة إنشاء القصة من بوابة المعلم لتفعيل المغامرة الكاملة.",
    en: "The app has been updated to show follow-up scenes after each answer. Please ask the teacher to regenerate the story from the Teacher Portal to unlock the full adventure.",
  },
  "student.backHome": { ar: "العودة للرئيسية", en: "Back to Home" },
  "student.viewScoreboard": { ar: "عرض لوحة النتائج", en: "View Scoreboard" },
  "student.namePrompt": { ar: "ما اسمك يا بطل؟", en: "What's your name, hero?" },
  "student.namePlaceholder": {
    ar: "اكتب اسمك هنا...",
    en: "Type your name here...",
  },
  "student.startAdventure": { ar: "ابدأ المغامرة", en: "Start Adventure" },
  "student.scene": { ar: "المشهد", en: "Scene" },
  "student.of": { ar: "من", en: "of" },
  "student.showHint": { ar: "اعرض تلميحاً", en: "Show a Hint" },
  "student.excellent": { ar: "ممتاز!", en: "Excellent!" },
  "student.explanationMoment": { ar: "لحظة شرح", en: "Learning Moment" },
  "student.keepTrying": {
    ar: "لا بأس، الأهم أنك تحاول. سنكمل المغامرة معاً.",
    en: "No worries, the important thing is you tried. Let's continue the adventure together.",
  },

  // Report
  "report.welcome": { ar: "مرحباً بك يا", en: "Welcome," },
  "report.completed": {
    ar: "لقد أكملت المغامرة التعليمية بنجاح.",
    en: "You have successfully completed the educational adventure.",
  },
  "report.mastery": { ar: "نسبة الإتقان", en: "Mastery Score" },
  "report.rank.first": { ar: "المركز الأول", en: "1st Place" },
  "report.rank.second": { ar: "المركز الثاني", en: "2nd Place" },
  "report.rank.third": { ar: "المركز الثالث", en: "3rd Place" },
  "report.rank.on": { ar: "ترتيبك على اللوحة", en: "Your rank on the board" },
  "report.rank.inBoard": { ar: "في لوحة النتائج", en: "on the scoreboard" },
  "report.correctAnswers": {
    ar: "إجابات صحيحة من المرة الأولى",
    en: "Correct answers on first try",
  },
  "report.correctivePaths": {
    ar: "مسارات تصحيحية للتعلم",
    en: "Corrective paths for learning",
  },
  "report.masteredConcepts": { ar: "مفاهيم أتقنتها:", en: "Mastered concepts:" },
  "report.needsReview": { ar: "تحتاج إلى مراجعة:", en: "Needs review:" },
  "report.viewScoreboard": {
    ar: "عرض لوحة النتائج",
    en: "View Scoreboard",
  },
  "report.backToTeacher": { ar: "العودة للمعلم", en: "Back to Teacher" },
};

export function translate(key: string, lang: Language): string {
  const entry = t[key];
  if (!entry) return key;
  return entry[lang] ?? entry.ar;
}
