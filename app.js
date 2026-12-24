/* ============================================================
   MY LIFE OS — app.js  (core: state, storage, auth, router,
   shell, UI primitives, charts, drag & drop)
   ============================================================ */
(function () {
  'use strict';

  var L = window.LOS;
  var App = window.App = {};
  var KEY = 'lifeos.v1';
  var SCHEMA = 4;                 // bump when the data shape changes
  var APP_VERSION = '2.9.9';      // shown in Settings, must match sw.js VERSION

  /* ---------------- tiny helpers ---------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function isoNow() { return new Date().toISOString(); }
  function nowMin() { return L.minutesOfDay(new Date()); }


  /* ---------------- arabic/persian digits ---------------- */
  var DIGIT_MAP = {
    '\u0660': '0', '\u0661': '1', '\u0662': '2', '\u0663': '3', '\u0664': '4',
    '\u0665': '5', '\u0666': '6', '\u0667': '7', '\u0668': '8', '\u0669': '9',
    '\u06F0': '0', '\u06F1': '1', '\u06F2': '2', '\u06F3': '3', '\u06F4': '4',
    '\u06F5': '5', '\u06F6': '6', '\u06F7': '7', '\u06F8': '8', '\u06F9': '9',
    '\u066B': '.', '\u066C': ','
  };
  function toDigits(v) {
    return String(v == null ? '' : v).replace(/[\u0660-\u0669\u06F0-\u06F9\u066B\u066C]/g, function (c) {
      return DIGIT_MAP[c] || c;
    });
  }
  function toNum(v) {
    var s = toDigits(v).replace(/[^0-9.\-]/g, '');
    var n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  }
  App.toDigits = toDigits; App.toNum = toNum;

  /* ---------------- i18n ---------------- */
  var EN = {
    'مهامي': 'My tasks', 'الداشبورد': 'Dashboard', 'المهام': 'Tasks', 'الأسبوع': 'Week',
    'الشهر': 'Month', 'المراجعة': 'Review', 'الإعدادات': 'Settings', 'اليوم': 'Today',
    'إضافة مهمة': 'Add task', 'مهمة جديدة': 'New task', 'تعديل المهمة': 'Edit task',
    'العنوان': 'Title', 'التصنيف': 'Category', 'الأولوية': 'Priority', 'التاريخ': 'Date',
    'البداية': 'Start', 'النهاية': 'End', 'المدة المتوقعة': 'Estimated duration',
    'الموعد النهائي': 'Deadline', 'ملاحظات': 'Notes', 'مهام فرعية': 'Subtasks',
    'حفظ': 'Save', 'إلغاء': 'Cancel', 'حذف': 'Delete', 'تعديل': 'Edit', 'إغلاق': 'Close',
    'مكتمل': 'Completed', 'قيد التنفيذ': 'Pending', 'متأخر': 'Overdue', 'الكل': 'All',
    'متبقي': 'Remaining', 'إجمالي مهام اليوم': "Today's tasks", 'نسبة الإنجاز': 'Completion',
    'سكور الالتزام': 'Discipline score', 'سلسلة الالتزام': 'Consistency streak',
    'أولويات اليوم': 'Top priorities', 'جدول اليوم': "Today's schedule",
    'تقدم الأسبوع': 'Week progress', 'تقدم الشهر': 'Month progress',
    'مراجعة اليوم': 'Daily review', 'لم تُكتب بعد': 'Not written yet',
    'اكتب مراجعة اليوم': 'Write the review', 'المسار': 'Progress',
    'حرجة': 'Critical', 'عالية': 'High', 'متوسطة': 'Medium', 'منخفضة': 'Low',
    'عمل': 'Work', 'دراسة': 'Study', 'صحة': 'Health', 'عائلة': 'Family',
    'شخصي': 'Personal', 'مالي': 'Finance', 'تدريب': 'Training',
    'مكتملة': 'Done', 'جزئية': 'Partial', 'مؤجلة': 'Postponed', 'فائتة': 'Missed',
    'مخطط': 'Planned', 'فعلي': 'Actual', 'المخطط مقابل الفعلي': 'Planned vs actual',
    'هدف الشهر': 'Monthly goal', 'أهداف الشهر': 'Monthly goals', 'إضافة هدف': 'Add goal',
    'مرحلة': 'Milestone', 'إضافة مرحلة': 'Add milestone', 'الأسبوع ١': 'Week 1',
    'ملخص الشهر': 'Month summary', 'ملخص الأداء': 'Performance summary',
    'بحث': 'Search', 'فلتر': 'Filter', 'قائمة': 'List', 'تقويم': 'Calendar',
    'لا توجد مهام': 'No tasks', 'ابدأ بإضافة أول مهمة': 'Add your first task',
    'لا توجد مهام في هذا اليوم': 'Nothing planned for this day',
    'كل شيء تحت السيطرة': 'All under control',
    'تم الحفظ': 'Saved', 'تم الحذف': 'Deleted', 'تم': 'Done',
    'تصدير نسخة احتياطية': 'Export backup', 'استيراد نسخة': 'Import backup',
    'تصدير CSV': 'Export CSV', 'مسح كل البيانات': 'Erase all data',
    'الاسم': 'Name', 'اللغة': 'Language', 'بداية الأسبوع': 'Week starts',
    'رمز الدخول': 'Passcode', 'قفل': 'Lock', 'قفل الآن': 'Lock now',
    'تعيين رمز': 'Set passcode', 'إزالة الرمز': 'Remove passcode',
    'الحساب': 'Profile', 'البيانات': 'Data', 'الأمان': 'Security', 'حول': 'About',
    'السبت': 'Saturday', 'الأحد': 'Sunday', 'الاثنين': 'Monday',
    'الإثنين': 'Monday', 'الثلاثاء': 'Tuesday', 'الأربعاء': 'Wednesday',
    'الخميس': 'Thursday', 'الجمعة': 'Friday',
    'التكرار': 'Repeat', 'مرة واحدة': 'One time', 'يومي': 'Daily', 'أسبوعي': 'Weekly',
    'شهري': 'Monthly', 'أيام معينة من الأسبوع': 'Specific weekdays', 'أيام معينة': 'Specific days',
    'المهمة المتكررة بترجع لوحدها في ميعادها الجاي أول ما تعلّم عليها خلصت.': 'A repeating task comes back on its next date as soon as you mark it done.',
    'هترجع تاني': 'Comes back', 'بتتكرر': 'Repeats',
    'يناير': 'January', 'فبراير': 'February', 'مارس': 'March', 'أبريل': 'April',
    'مايو': 'May', 'يونيو': 'June', 'يوليو': 'July', 'أغسطس': 'August',
    'سبتمبر': 'September', 'أكتوبر': 'October', 'نوفمبر': 'November', 'ديسمبر': 'December',
    'مهمة': 'task', 'مهام': 'tasks', 'ساعة': 'hour', 'دقيقة': 'min',
    'صباح الخير': 'Good morning', 'مساء الخير': 'Good evening', 'أهلاً': 'Hello',
    'أهداف الأسبوع': "Week's objective", 'هدف الأسبوع': "This week's objective",
    'اكتب هدف الأسبوع': 'Write the week objective',
    'ماذا أنجزت اليوم؟': 'What did you achieve today?', 'ما لم تنجزه ولماذا؟': 'What you did not finish, and why?',
    'ما الذي شتتك؟': 'What distracted you?', 'ماذا تعلمت اليوم؟': 'What did you learn today?',
    'ما الذي ستحسّنه غدًا؟': 'What will you improve tomorrow?',
    'ما الذي سار جيدًا؟': 'What went well?', 'ما الذي لم يسر جيدًا؟': 'What did not go well?',
    'أي أهداف حققتها؟': 'Which goals did you hit?', 'أي عادات تحتاج تحسين؟': 'Which habits need work?',
    'أولويات الأسبوع القادم': "Next week's priorities",
    'مراجعة أسبوعية': 'Weekly review', 'مراجعة شهرية': 'Monthly review',
    'يومي': 'Daily', 'أسبوعي': 'Weekly', 'شهري': 'Monthly',
    'مهمة فرعية': 'Subtask', 'إضافة': 'Add', 'تأجيل يوم': 'Postpone a day',
    'حذف المهمة': 'Delete task', 'حفظ التعديلات': 'Save changes',
    'اختر تصنيف': 'Pick a category', 'بدون تصنيف': 'Uncategorised',
    'أفضل يوم': 'Best day', 'متوسط الالتزام بالجدول': 'Avg. schedule adherence',
    'مراجعات مكتوبة': 'Reviews written', 'أهداف الشهر المنجزة': 'Monthly goals hit',
    'لا توجد أهداف لهذا الشهر': 'No goals for this month',
    'أضف هدفًا واربطه بمراحل أسبوعية': 'Add a goal and break it into weekly milestones',
    'ابدأ يومك': 'Start your day', 'المرحلة الأولى': 'Phase 1',
    'المرحلة التانية': 'Phase 2', 'قادم قريبًا': 'Coming soon',
    'عادات': 'Habits', 'الالتزام بالجدول': 'Schedule adherence',
    'كيف يُحسب السكور؟': 'How is the score calculated?',
    'وزن العادات (٣٠٪) هيتفعّل في المرحلة التانية': 'The habits weight (30%) activates in Phase 2',
    'نسخ احتياطي': 'Backup', 'حجم البيانات': 'Data size', 'آخر حفظ': 'Last saved',
    'مسح': 'Erase', 'أنت متأكد؟': 'Are you sure?', 'نعم، امسح': 'Yes, erase',
    'تم إنشاء حسابك': 'Your account is created', 'ابدأ': 'Start',
    'اسمك': 'Your name', 'رمز اختياري (٤ أرقام أو أكثر)': 'Optional passcode (4+ characters)',
    'تأكيد الرمز': 'Confirm passcode', 'الرمز لا يطابق': 'Passcodes do not match',
    'رمز قصير': 'Passcode too short', 'رمز غلط': 'Wrong passcode',
    'أدخل الرمز للمتابعة': 'Enter your passcode to continue',
    'دخول': 'Enter', 'تسجيل الخروج': 'Sign out', 'حذف الرمز': 'Remove passcode',
    'بيانات محفوظة على جهازك': 'Data stored on this device',
    'إضافة إلى الشاشة الرئيسية': 'Add to home screen',
    'تخطيط اليوم': 'Daily planner', 'الخطة الأسبوعية': 'Weekly planner',
    'الخطة الشهرية': 'Monthly planner', 'قائمة المهام': 'Task list',
    'مهام متأخرة': 'Overdue tasks', 'مهام الأسبوع': 'This week',
    'ملاحظة سريعة': 'Quick note', 'أضف': 'Add', 'إضافة للمخطط': 'Add to planner',
    "LifeMax نسخة أولى شغالة على جهازك: مهام، تخطيط يومي وأسبوعي وشهري، أهداف شهرية، سكور التزام، ومراجعات.": "LifeMax v1 runs on this device: tasks, daily, weekly and monthly planning, monthly goals, a discipline score and reviews.",
    "آخر ٧ أيام": "Last 7 days",
    "إجمالي": "Total",
    "إنجاز": "Achievement",
    "اسحب المهمة على يوم تاني لنقلها": "Drag a task onto another day to move it",
    "اكتب اسم الهدف": "Enter the goal title",
    "اكتب اسمك": "Enter your name",
    "اكتب مهمة واضغط Enter": "Type a task and press Enter",
    "الأيام": "Days",
    "التطبيق هيفتح من غير رمز على الجهاز ده.": "The app will open without a passcode on this device.",
    "الجدول": "Schedule",
    "الحالة": "Status",
    "الرمز بيقفل التطبيق على الجهاز ده بس. الحساب على أكتر من جهاز محتاج سيرفر — التحويل جاهز في الخطة.": "The passcode locks the app on this device only. Using it on more than one device needs a server; that upgrade is planned.",
    "الرمز بيقفل التطبيق على الجهاز ده. التطبيق مش بيبعت بياناتك لأي سيرفر.": "The passcode locks the app on this device. Nothing is sent to any server.",
    "الساعات الفعلية بتتحسب من «الوقت الفعلي» اللي بتسجله في المهمة، ولو مش مسجّل بياخد المدة المتوقعة.": "Actual hours use the actual time you log on a task; when it is empty the estimate is used.",
    "العادات وسلسلتها، وأهداف الحياة بالتصنيفات الستة.": "Habits and streaks, plus life goals across the six categories.",
    "الكتابة هي اللي بتحوّل اليوم لتجربة مستفادة": "Writing is what turns a day into a lesson",
    "المدة المتوقعة (دقيقة)": "Estimated duration (min)",
    "المرحلة": "Milestone",
    "المرحلة التالتة": "Phase 3",
    "المرحلة الرابعة": "Phase 4",
    "الملف مش نسخة صحيحة": "That file is not a valid backup",
    "المهام ٤٠٪ (المكتمل = ١، الجزئي = ٠٫٥) · الالتزام بالجدول ٢٠٪ (خلّصت في وقتها ولا بعد) · مراجعة اليوم ١٠٪ · العادات ٣٠٪ (المرحلة التانية). المكوّن اللي مالوش بيانات بيُستثنى وبيتوزّع وزنه على الباقي، عشان السكور يفضل من ١٠٠.": "Tasks 40% (done = 1, partial = 0.5), schedule adherence 20% (finished on time or late), daily review 10%, habits 30% (Phase 2). A component with no data is excluded and its weight is spread over the rest, so the score stays out of 100.",
    "المهمة هتتشال نهائيًا من كل الخطط والمراجعات المرتبطة بها. مفيش رجوع.": "The task is removed from every plan and review. This cannot be undone.",
    "النسخة الاحتياطية بتحفظ كل حاجة: المهام، الخطط، الأهداف، والمراجعات. نزّلها كل فترة — لو مسحت بيانات المتصفح البيانات بتضيع.": "The backup holds everything: tasks, plans, goals and reviews. Download one now and then; clearing browser data erases the app data.",
    "النسخة هتستبدل كل البيانات الحالية على الجهاز ده.": "This backup replaces all data on this device.",
    "الهدف ومراحله هيتشالوا. المهام المرتبطة بيه مش هتتشال.": "The goal and its milestones are removed. Linked tasks stay.",
    "الوقت الفعلي (دقيقة)": "Actual time (min)",
    "بدون": "None",
    "بدون وقت": "No time set",
    "بمواعيد": "with times",
    "بياناتك على جهازك": "Your data on your device",
    "بيتحفظ تلقائيًا": "Autosaved",
    "تحليلات أعمق وتقارير شهرية.": "Deeper analytics and monthly reports.",
    "ترتيب": "Reorder",
    "تعذّر التصدير": "Export failed",
    "تعذّر الحفظ — مساحة التخزين ممتلئة": "Could not save: storage is full",
    "تغيير الرمز": "Change passcode",
    "تقويم الشهر": "Month calendar",
    "تم الاستيراد": "Imported",
    "تم المسح": "Erased",
    "تم النقل إلى ": "Moved to ",
    "تم تنزيل الملف": "File downloaded",
    "تم تنزيل النسخة": "Backup downloaded",
    "تنبيهات ومساعد شخصي.": "Notifications and a personal assistant.",
    "حذف الهدف": "Delete goal",
    "خلصت": "Finished",
    "خمس أسئلة بتقفل الأسبوع وتفتح اللي بعده.": "Five questions that close the week and open the next one.",
    "خمس أسئلة قصيرة بتخلي سكور اليوم أدق.": "Five short questions make the day score more accurate.",
    "خمس أسئلة قصيرة في آخر اليوم بتخلي السكور أدق.": "Five short questions at the end of the day make the score more accurate.",
    "ساعات فعلية": "Actual hours",
    "ساعات مخطط لها": "Planned hours",
    "ضيف مراحل أسبوعية عشان تتابع التقدم.": "Add weekly milestones to track progress.",
    "ضيف واحدة": "Add one",
    "فتح المراجعة": "Open the review",
    "كل المهام": "All tasks",
    "كل ما زاد اللون، زاد الإنجاز": "The stronger the colour, the more you finished",
    "لسه": "not yet",
    "لسه مفيش بيانات النهاردة": "No data for today yet",
    "للحساب على أكتر من جهاز: التحويل لسيرفر جاهز في الخطة، ومحتاج حساب استضافة وداتابيز.": "To use it on more than one device the move to a server is planned; it needs a hosting and database account.",
    "ماذا أنجزت اليوم؟ (٣ حاجات)": "What did you achieve today? (3 things)",
    "متأكد؟": "Are you sure?",
    "محتاج قرار": "needs a decision",
    "مرتبط بهدف الشهر": "Linked to a monthly goal",
    "مفيش أولويات حرجة مسجّلة. ": "No critical priorities logged. ",
    "مفيش مهام مطابقة للفلتر ده.": "No tasks match this filter.",
    "مفيش مواعيد محددة النهاردة — ضيف مهمة بوقت وهتظهر هنا.": "No timed items today. Add a task with a time and it shows here.",
    "مقبول — فيه مجال أحسن": "Fair: room to improve",
    "من ١٠٠": "out of 100",
    "مهام الشهر": "Month tasks",
    "مهام اليوم اللي لسه من غير مواعيد — اسحبها أو عدّلها وحدّد لها وقت.": "Today's tasks without a time. Drag or edit one to give it a slot.",
    "مهام مخطط لها": "Planned tasks",
    "مهام مرتبطة": "linked tasks",
    "نسبة إنجاز الأسبوع": "Week completion",
    "نظامك الشخصي للمهام والتخطيط. بياناتك بتتحفظ على جهازك، ومفيش سيرفر بيشوفها.": "Your personal system for tasks and planning. Everything is saved on your device; no server sees it.",
    "نعم": "Yes",
    "هذا الأسبوع": "This week",
    "هذا الشهر": "This month",
    "هيتشال كل حاجة: المهام والخطط والأهداف والمراجعات. نزّل نسخة احتياطية الأول لو محتاجها.": "Everything goes: tasks, plans, goals and reviews. Download a backup first if you need one.",
    "يوم ضعيف — ابدأ بحاجة واحدة": "Weak day: start with one thing",
    "يوم قوي": "Strong day",
    "يوم متتالي بسكور ٦٠ أو أكتر": "days in a row scoring 60+",
    "يوم ممتاز — كمّل بنفس النمط": "Excellent day: keep the pattern",
    "عادات النهاردة": "Today's habits",
    "ضيف عادة عشان وزن الـ٣٠٪ يتفعّل": "Add a habit to activate the 30% weight",
    "أطول سلسلة عادة": "Best habit streak",
    "فترة": "periods",
    "متوسط تقدم الأهداف": "Average goal progress",
    "العادات": "Habits",
    "الأهداف": "Goals",
    "كل العادات": "All habits",
    "مرتبط بهدف الحياة": "Linked to a life goal",
    "في اليوم": "a day",
    "كل يوم": "every day",
    "في الأسبوع": "a week",
    "في الشهر": "a month",
    "في الفترة": "this period",
    "مفيش عادات لسه": "No habits yet",
    "أول عادة صغيرة بتتحول لسلسلة بعد أسبوعين.": "One small habit turns into a streak in two weeks.",
    "عادة جديدة": "New habit",
    "سلسلة": "streak",
    "انتظام": "consistency",
    "أطول سلسلة": "best streak",
    "تسجيل اليوم": "Log today",
    "آخر ٤ أسابيع": "Last 4 weeks",
    "عادة": "habit",
    "بتتحسب بوزن ٣٠٪ من سكور الالتزام": "weighted 30% of the discipline score",
    "فترة متتالية": "periods in a row",
    "متوسط الانتظام": "Average consistency",
    "آخر ٣٠ فترة": "last 30 periods",
    "لسه مفيش عادات.": "No habits yet.",
    "إزاي بتتحسب": "How it is calculated",
    "كل عادة ليها فترة (يوم/أسبوع/شهر) وهدف عدد مرات. تسجيل اليوم بيزوّد عدّاد الفترة. العادة بتتحقق لما توصل للهدف، والسلسلة بتزيد مع كل فترة متحققة.": "Each habit has a period (day, week, month) and a target count. Logging today adds to the period counter. The habit is met when the count reaches the target, and the streak grows with each met period.",
    "في سكور الالتزام: نسبة تحقق كل عادة في فترتها بتتوسط على كل العادات = وزن العادات (٣٠٪). يعني عادة أسبوعية هدفها ٣ ومحققت ٢ بتدي ٦٧٪ منها.": "In the discipline score, each habit's progress in its period is averaged across all habits: that is the habits weight (30%). A weekly habit targeting 3 and at 2 gives 67% of its share.",
    "من": "from",
    "إلى": "to",
    "يوم باقي": "days left",
    "فات الموعد": "past due",
    "مقياس النجاح": "Success measure",
    "مفيش أهداف لسه": "No goals yet",
    "حدد هدف واحد بموعد ومقياس نجاح، وقسّمه لمراحل.": "Set one goal with a date and a success measure, then break it into milestones.",
    "هدف جديد": "New goal",
    "أهداف الحياة": "Life goals",
    "هدف": "goal",
    "متوسط التقدم": "Average progress",
    "أهداف شغالة": "Active goals",
    "أهداف اكتملت": "Completed goals",
    "تعديل العادة": "Edit habit",
    "اسم العادة": "Habit name",
    "مثال: قراءة ٢٠ صفحة": "e.g. read 20 pages",
    "التكرار": "Frequency",
    "عدد المرات في الفترة": "Times per period",
    "الهدف": "Target",
    "تعديل الهدف": "Edit goal",
    "عنوان الهدف": "Goal title",
    "الوصف": "Description",
    "مثال: ١٠ عملاء جدد": "e.g. 10 new clients",
    "تاريخ البداية": "Start date",
    "التاريخ المستهدف": "Target date",
    "نسبة التقدم اليدوية (لو مفيش مراحل أو مهام مرتبطة)": "Manual progress (when there are no milestones or linked tasks)",
    "المراحل": "Milestones",
    "حذف العادة": "Delete habit",
    "العادة وسجلها هيتشالوا نهائيًا.": "The habit and its log are removed for good.",
    "تاريخ مستهدف": "Target date",
    "فيه نسخة جديدة من التطبيق": "A new version of the app is ready",
    "تحديث": "Update",
    "بعدين": "Later",
    "النسخة الاحتياطية والاستعادة": "Backup and restore",
    "نسخة احتياطية": "Backup",
    "استعادة من نسخة": "Restore from backup",
    "أهداف": "Goals",
    "مراجعات": "Reviews",
    "آخر نسخة احتياطية": "Last backup",
    "ما عملتش نسخة احتياطية قبل كده": "No backup yet",
    "التطبيق بيحدّث نفسه: لو نزلت نسخة جديدة هيظهرلك شريط «فيه نسخة جديدة» وتحدّث بضغطة، وبياناتك مش بتتأثر.": "The app updates itself: when a new version ships a bar appears, one tap updates it, and your data is untouched.",
    "النسخة الاحتياطية ملف فيه كل حاجة: المهام والخطط والأهداف والعادات والمراجعات. الاستعادة بتستبدل كل اللي على الجهاز — وهتشوف الأول إيه اللي في الملف وإيه اللي هيتغير قبل ما تأكد.": "The backup is one file with everything: tasks, plans, goals, habits and reviews. Restoring replaces what is on this device, and you see what the file holds and what will change before you confirm.",
    "الملف": "File",
    "تاريخ الملف": "File date",
    "اللي في الملف ← اللي عندك دلوقتي": "In the file, then what you have now",
    "الاستعادة هتستبدل كل البيانات الحالية. البيانات الحالية بتتحفظ نسخة داخل المتصفح قبل الاستبدال.": "Restoring replaces all current data. The current data is kept as a copy inside the browser before the swap.",
    "استعادة": "Restore",
    "المظهر": "Appearance",
    "تبديل المظهر": "Switch appearance",
    "الوضع الفاتح": "Light mode",
    "الوضع الداكن": "Dark mode",
    "تلقائي": "Auto",
    "داكن": "Dark",
    "فاتح": "Light",
    "بيتحفظ على الجهاز": "Saved on this device",
    "«تلقائي» بيمشي على إعداد الآيفون. الاختيار اليدوي بيتحفظ ويفضل زي ما هو.": "Auto follows your iPhone setting. A manual choice is saved and stays.",
    "المظهر بيتحفظ على الجهاز ده ويفضل زي ما اختار.": "The appearance is saved on this device and stays as chosen.",
    "التحليلات": "Analytics",
    "مركز النمو": "Growth centre",
    "التقرير الشهري": "Monthly report",
    "المزيد": "More",
    "كل الأقسام": "All sections",
    "كل رقم هنا محسوب من بياناتك": "Every number here comes from your data",
    "إنجاز آخر ٣٠ يوم": "30-day completion",
    "الالتزام بالجدول": "Schedule adherence",
    "متوسط سكور الالتزام": "Average discipline score",
    "سلسلة الالتزام": "Discipline streak",
    "الاتجاه اليومي": "Daily trend",
    "آخر ١٤ يوم": "Last 14 days",
    "أحسن يوم": "Best day",
    "الاتجاه الأسبوعي": "Weekly trend",
    "آخر ٨ أسابيع": "Last 8 weeks",
    "الاتجاه الشهري": "Monthly trend",
    "آخر ٦ شهور": "Last 6 months",
    "المخطط مقابل الفعلي": "Planned vs actual",
    "آخر ٧ أيام": "Last 7 days",
    "لسه مفيش ساعات مسجلة": "No logged hours yet",
    "حدد مدة للمهام عشان تقارن.": "Set task durations to compare.",
    "مخطط": "Planned",
    "فعلي": "Actual",
    "تاريخ سكور الالتزام": "Discipline history",
    "آخر ٣٠ يوم": "Last 30 days",
    "لسه مفيش سكور": "No score yet",
    "السكور بيبدأ يظهر لما يكون فيه مهام أو عادات.": "The score appears once you have tasks or habits.",
    "أكتر أيام إنتاجية": "Most productive days",
    "المهام اللي بتتأجل أكتر": "Tasks that slip most",
    "اتأجلت": "Moved",
    "مرة": "times",
    "متأخرة": "overdue by",
    "يوم": "days",
    "افتح": "Open",
    "مفيش مهام بتتأجل": "Nothing is slipping",
    "كل مهامك ماشية في وقتها.": "All your tasks are on time.",
    "اقتراحات من بياناتك": "Suggestions from your data",
    "مبنية على أرقامك": "Built from your numbers",
    "لسه مفيش اقتراحات": "No suggestions yet",
    "كمّل بيانات أسبوع وهتلاقي ملاحظات هنا.": "A week of data and notes will show up here.",
    "انتظام العادات": "Habit consistency",
    "آخر ٤ فترات": "Last 4 periods",
    "لسه مفيش عادات": "No habits yet",
    "ضيف عادة من صفحة العادات.": "Add a habit from the habits page.",
    "سجل صغير كل يوم، ومراجعة كل أسبوع وشهر": "A small daily log, a weekly and monthly review",
    "تأمل النهاردة": "Today's reflection",
    "إيه أحسن حاجة عملتها النهاردة؟": "What was the best thing you did today?",
    "إيه اللي كان ممكن يكون أحسن؟": "What could have gone better?",
    "هتعمل إيه مختلف بكرة؟": "What will you do differently tomorrow?",
    "اكتب سطر": "Write a line",
    "بيتحفظ لوحده وانت بتكتب.": "Saves by itself as you type.",
    "التقييم الأسبوعي": "Weekly review",
    "قيّم أسبوعك من ١٠": "Rate your week out of 10",
    "إيه اللي مشي كويس؟": "What went well?",
    "إيه اللي هتحسنه الأسبوع الجاي؟": "What will you improve next week?",
    "المراجعة الشهرية": "Monthly review",
    "أهم إنجاز في الشهر": "Biggest win this month",
    "أهم درس": "Biggest lesson",
    "تركيز الشهر الجاي": "Next month's focus",
    "افتح التقرير الشهري": "Open the monthly report",
    "دفتر الإنجازات": "Wins notebook",
    "اكتب إنجاز": "Write a win",
    "لسه مفيش إنجازات مسجلة": "No wins logged yet",
    "أول إنجاز تكتبه هيبان هنا.": "Your first win shows up here.",
    "دروس مستفادة": "Lessons learned",
    "اكتب درس": "Write a lesson",
    "لسه مفيش دروس": "No lessons yet",
    "الدرس اللي مش مكتوب بيتكرر.": "A lesson you do not write down repeats.",
    "اتسجل في دفتر الإنجازات": "Added to your wins",
    "اتسجل الدرس": "Lesson saved",
    "مهام مخططة": "Planned tasks",
    "خلصت": "Completed",
    "أيام مراجعة": "Review days",
    "مراجعة يومية": "daily review",
    "الوقت": "Time",
    "أفضل أسبوع": "Best week",
    "إنجازات الشهر": "Wins this month",
    "دروس الشهر": "Lessons this month",
    "ملاحظات الشهر": "Month notes",
    "مفيش إنجازات مكتوبة الشهر ده.": "No wins written this month.",
    "مفيش دروس مكتوبة الشهر ده.": "No lessons written this month.",
    "مفيش عادات مسجلة.": "No habits recorded.",
    "مفيش أهداف مسجلة.": "No goals recorded.",
    "تصدير التقرير": "Export report",
    "التقرير اتصدّر": "Report exported",
    "الشهر السابق": "Previous month",
    "الشهر التالي": "Next month",
    "الشهر ده لسه فاضي": "This month is still empty",
    "أول ما تسجل مهام أو مراجعات، التقرير هيتكوّن لوحده.": "Once you log tasks or reviews, the report builds itself.",
    "على أيام الشهر": "across the month",
    "يوم فيه مهام": "days with tasks",
    "إنجاز": "completion",
    "سجل تقدمك": "your progress log",
    "الساعات المخططة مقابل الفعلية": "Planned vs actual hours",
  };

  var lang = 'ar';
  function T(s, vars) {
    var out = (lang === 'en' && EN[s]) ? EN[s] : s;
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        out = out.replace(new RegExp('\\{' + k + '\\}', 'g'), vars[k]);
      });
    }
    return out;
  }
  App.T = T;
  App.esc = esc;
  App.$ = $; App.$$ = $$;
  App.lang = function () { return lang; };

  var NF = new Intl.NumberFormat('en-US');
  function num(n) { return NF.format(Number(n) || 0); }
  App.num = num;

  function locale() { return lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB'; }
  function fmtDate(key, opts) {
    var d = L.parseKey(key);
    var o = Object.assign({ weekday: 'long', day: 'numeric', month: 'long' }, opts || {});
    try { return new Intl.DateTimeFormat(locale(), o).format(d); } catch (e) { return key; }
  }
  function fmtShort(key) {
    try { return new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short' }).format(L.parseKey(key)); }
    catch (e) { return key; }
  }
  function fmtMonth(mk) {
    try { return new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric' }).format(L.parseKey(mk + '-01')); }
    catch (e) { return mk; }
  }
  function dowShort(k) {
    try { return new Intl.DateTimeFormat(locale(), { weekday: 'short' }).format(L.parseKey(k)); }
    catch (e) { return k; }
  }
  App.fmtDate = fmtDate; App.fmtShort = fmtShort; App.fmtMonth = fmtMonth; App.dowShort = dowShort;

  /* ---------------- icons ---------------- */
  var PATHS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
    check: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    tasks: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 11h18"/>',
    week: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 11h18M8 3v4M16 3v4M7 15h2M12 15h2M17 15h2"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.4-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4.6a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 11a2 2 0 1 1 0 4z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    flag: '<path d="M5 21V4h9l-1 3h6l-2 5 2 5h-6l-1-3H5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    up: '<path d="M6 15l6-6 6 6"/>',
    download: '<path d="M12 3v12M7 11l5 5 5-5"/><path d="M4 20h16"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 20h16"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18a15 15 0 0 1 0-18"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
    drag: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
    flame: '<path d="M12 3c3 4 5 5.5 5 9a5 5 0 0 1-10 0c0-2 1-3.5 2-5 .5 1 1.5 1.5 1.5 1.5S12 6 12 3z"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    play: '<path d="M7 4.5v15l13-7.5z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    repeat: '<path d="M4 12a8 8 0 0 1 13.7-5.7L20 8"/><path d="M20 4v4h-4"/><path d="M20 12a8 8 0 0 1-13.7 5.7L4 16"/><path d="M4 20v-4h4"/>'
  };
  function ico(name, size) {
    var s = size || 18;
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (PATHS[name] || '') + '</svg>';
  }
  App.ico = ico;

  /* ---------------- state ---------------- */
  var state = App.state = {
    db: null,
    locked: false,
    route: { name: 'dashboard', p: [] },
    ui: {
      taskFilter: 'today', taskQuery: '', taskMode: 'list',
      calMonth: null, reviewTab: 'daily', reviewDay: null,
      editor: null, confirm: null, showScoreHelp: false, settingsTab: 'profile'
    }
  };

  function defaultDB(name) {
    var today = L.todayKey();
    return {
      v: SCHEMA,
      profile: {
        name: name || '', lang: 'ar', createdAt: isoNow(),
        passcode: null, onboarded: false, weekStart: 6
      },
      settings: { dayStart: '08:00', dayEnd: '22:00', reminders: { plan: '08:00', review: '21:30', enabled: false }, ai: { enabled: false, key: '', model: 'gemini-3.5-flash-lite' } },
      tasks: [], weeks: {}, months: {}, reviews: {}, habits: [], goals: [],
      wins: [], lessons: [], reflect: {},
      meta: { lastOpen: isoNow(), created: isoNow(), today: today }
    };
  }
  App.defaultDB = defaultDB;

  function migrate(d) {
    if (!d || typeof d !== 'object') return null;
    var from = Number(d.v) || 1;
    if (from < SCHEMA) {
      try { localStorage.setItem('lifeos.premigrate.v' + from, JSON.stringify(d)); } catch (e) { }
    }
    d.profile = d.profile || {};
    d.profile.weekStart = d.profile.weekStart == null ? 6 : d.profile.weekStart;
    d.profile.lang = d.profile.lang === 'en' ? 'en' : 'ar';
    d.settings = d.settings || {};
    d.tasks = Array.isArray(d.tasks) ? d.tasks : [];
    d.weeks = d.weeks || {};
    d.months = d.months || {};
    d.reviews = d.reviews || {};
    d.habits = Array.isArray(d.habits) ? d.habits : [];
    d.goals = Array.isArray(d.goals) ? d.goals : [];
    d.wins = Array.isArray(d.wins) ? d.wins : [];
    d.lessons = Array.isArray(d.lessons) ? d.lessons : [];
    d.reflect = (d.reflect && typeof d.reflect === 'object') ? d.reflect : {};
    d.tasks.forEach(function (t) { t.deferCount = Number(t.deferCount) || 0; });
    d.habits.forEach(function (h) { h.log = h.log || {}; h.cadence = h.cadence || 'daily'; h.target = Math.max(1, Number(h.target) || 1); });
    d.goals.forEach(function (g) { g.milestones = Array.isArray(g.milestones) ? g.milestones : []; g.category = g.category || 'career'; });
    d.meta = d.meta || {};
    // one-time: models that Google no longer serves to new keys -> the working default
    if (d.settings && d.settings.ai) {
      var oldModel = String(d.settings.ai.model || '');
      if (oldModel === 'gemini-2.5-flash' || oldModel === 'gemini-2.5-flash-lite' || oldModel === 'gemini-flash-latest') {
        d.settings.ai.model = 'gemini-3.5-flash-lite';
      } else if (!oldModel) {
        d.settings.ai.model = 'gemini-3.5-flash-lite';
      }
    }
    d.v = SCHEMA;
    d.tasks.forEach(function (t) {
      t.id = t.id || L.uid('t');
      t.subtasks = Array.isArray(t.subtasks) ? t.subtasks : [];
      t.status = t.status || 'todo';
      t.priority = t.priority || 'medium';
      if (t.order == null) t.order = 0;
      Recur.normalize(t);
    });
    return d;
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      return migrate(JSON.parse(raw));
    } catch (e) { return null; }
  }

  var saveTimer = null;
  function save(opts) {
    opts = opts || {};
    try {
      localStorage.setItem(KEY, JSON.stringify(state.db));
      state.db.meta = state.db.meta || {};
      state.db.meta.lastSave = isoNow();
      if (!opts.silent) flashSaved();
      return true;
    } catch (e) {
      toast(T('تعذّر الحفظ — مساحة التخزين ممتلئة'));
      return false;
    }
  }
  App.save = save;

  function flashSaved() {
    var el = $('#save-flag');
    if (!el) return;
    el.textContent = '✓ ' + T('تم الحفظ');
    el.classList.add('on');
    clearTimeout(flashSaved._t);
    flashSaved._t = setTimeout(function () { el.classList.remove('on'); }, 1400);
  }

  /* ---------------- toast ---------------- */
  function toast(msg) {
    var root = $('#toast-root');
    if (!root) return;
    root.innerHTML = '<div class="toast">' + esc(msg) + '</div>';
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { root.innerHTML = ''; }, 2200);
  }
  App.toast = toast;

  /* ---------------- auth ---------------- */
  function hex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) { return pad2(b.toString(16)); }).join('');
  }
  function randHex(n) {
    var a = new Uint8Array(n);
    (window.crypto || {}).getRandomValues ? window.crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.floor(Math.random() * 256); });
    return hex(a);
  }
  function hexToBuf(h) {
    var out = new Uint8Array(h.length / 2);
    for (var i = 0; i < out.length; i++) out[i] = parseInt(h.substr(i * 2, 2), 16);
    return out;
  }
  // PBKDF2-SHA256 when the page is a secure context (GitHub Pages is),
  // a slower-but-real fallback hash when it is not (e.g. opened from a file).
  function hashPass(pass, saltHex) {
    if (window.crypto && window.crypto.subtle) {
      return window.crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits'])
        .then(function (km) {
          return window.crypto.subtle.deriveBits(
            { name: 'PBKDF2', salt: hexToBuf(saltHex), iterations: 150000, hash: 'SHA-256' }, km, 256);
        })
        .then(function (bits) { return 'p1:' + hex(bits); });
    }
    var s = pass + '|' + saltHex, h1 = 0x811c9dc5, h2 = 0x1000193;
    for (var r = 0; r < 20000; r++) {
      for (var i = 0; i < s.length; i++) {
        h1 = (h1 ^ s.charCodeAt(i)) >>> 0; h1 = (h1 * 16777619) >>> 0;
        h2 = (h2 + s.charCodeAt(i) * (i + 7)) >>> 0; h2 = (h2 * 2654435761) >>> 0;
      }
    }
    return Promise.resolve('f1:' + h1.toString(16) + h2.toString(16));
  }
  App.hashPass = hashPass;
  App.version = APP_VERSION;
  App.schema = SCHEMA;

  /* ---------------- theme ---------------- */
  var THEME_KEY = 'lifeos.theme';
  function themeChoice() {
    try {
      var v = localStorage.getItem(THEME_KEY);
      return (v === 'light' || v === 'dark') ? v : 'auto';
    } catch (e) { return 'auto'; }
  }
  function systemTheme() {
    try {
      return (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) ? 'light' : 'dark';
    } catch (e) { return 'dark'; }
  }
  function resolvedTheme() { var c = themeChoice(); return c === 'auto' ? systemTheme() : c; }
  function applyTheme() {
    var t = resolvedTheme();
    document.documentElement.setAttribute('data-theme', t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'light' ? '#f6f2e9' : '#08090b');
    return t;
  }
  App.theme = {
    choice: themeChoice,
    current: resolvedTheme,
    apply: applyTheme,
    set: function (c) {
      try {
        if (c === 'auto') localStorage.removeItem(THEME_KEY);
        else localStorage.setItem(THEME_KEY, c);
      } catch (e) {}
      applyTheme();
      if (App.render) App.render();
    }
  };
  try {
    if (window.matchMedia) {
      var mqLight = window.matchMedia('(prefers-color-scheme: light)');
      var onSchemeChange = function () {
        if (themeChoice() === 'auto') { applyTheme(); if (App.render) App.render(); }
      };
      if (mqLight.addEventListener) mqLight.addEventListener('change', onSchemeChange);
      else if (mqLight.addListener) mqLight.addListener(onSchemeChange);
    }
  } catch (e) {}

  /* ---------------- router ---------------- */
  var ROUTES = ['dashboard', 'tasks', 'day', 'week', 'month', 'review', 'settings', 'habits', 'goals', 'insights', 'growth', 'report', 'more', 'assistant'];

  function parseHash() {
    var raw = (location.hash || '').replace(/^#\/?/, '');
    var parts = raw.split('/').filter(Boolean);
    var name = ROUTES.indexOf(parts[0]) >= 0 ? parts[0] : 'dashboard';
    return { name: name, p: parts.slice(1) };
  }
  App.go = function (path) {
    if (('#' + path) === location.hash) render();
    else location.hash = path;
  };

  function render() {
    state.route = parseHash();
    applyLang();
    var root = $('#app');
    if (!state.db || !state.db.profile.onboarded) { root.innerHTML = gateHTML(); afterRender(); return; }
    if (state.locked) { root.innerHTML = lockHTML(); afterRender(); return; }
    var view = (App.views[state.route.name] || App.views.dashboard)();
    root.innerHTML = shellHTML(view);
    afterRender();
  }
  App.render = render;

  function applyLang() {
    applyTheme();
    lang = (state.db && state.db.profile && state.db.profile.lang === 'en') ? 'en' : 'ar';
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.body.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }

  /* ---------------- shell ---------------- */
  var NAV = [
    { id: 'dashboard', label: 'الداشبورد', icon: 'home' },
    { id: 'tasks', label: 'المهام', icon: 'tasks' },
    { id: 'day', label: 'تخطيط اليوم', icon: 'calendar' },
    { id: 'week', label: 'الخطة الأسبوعية', icon: 'week' },
    { id: 'month', label: 'الخطة الشهرية', icon: 'target' },
    { id: 'habits', label: 'العادات', icon: 'flame' },
    { id: 'goals', label: 'أهداف الحياة', icon: 'shield' },
    { id: 'insights', label: 'التحليلات', icon: 'chart' },
    { id: 'growth', label: 'مركز النمو', icon: 'sparkle' },
    { id: 'report', label: 'التقرير الشهري', icon: 'doc' },
    { id: 'review', label: 'المراجعة', icon: 'sparkle' },
    { id: 'settings', label: 'الإعدادات', icon: 'settings' }
  ];
  var TABS = [
    { id: 'dashboard', label: 'الرئيسية', icon: 'home' },
    { id: 'tasks', label: 'المهام', icon: 'tasks' },
    { id: 'habits', label: 'العادات', icon: 'flame' },
    { id: 'insights', label: 'التحليلات', icon: 'chart' },
    { id: 'more', label: 'المزيد', icon: 'menu' }
  ];

  var MORE_ROUTES = ['day', 'week', 'month', 'goals', 'growth', 'report', 'review', 'settings'];
  function isActive(id) {
    var r = state.route.name;
    if (id === 'more') return MORE_ROUTES.indexOf(r) >= 0;
    if (id === 'day') return r === 'day';
    return r === id;
  }

  function shellHTML(view) {
    var p = state.db.profile;
    var initials = (p.name || 'A').trim().slice(0, 1).toUpperCase();
    var nav = NAV.map(function (n) {
      return '<button class="nav-item' + (isActive(n.id) ? ' is-active' : '') + '" data-act="nav" data-to="' + n.id + '">' +
        ico(n.icon) + '<span>' + T(n.label) + '</span></button>';
    }).join('');
    var tabs = TABS.map(function (n) {
      return '<button class="' + (isActive(n.id) ? 'is-active' : '') + '" data-act="nav" data-to="' + n.id + '">' +
        ico(n.icon, 20) + '<span>' + T(n.label) + '</span></button>';
    }).join('');
    return '' +
      '<div class="app">' +
      '<aside class="side">' +
      '<div class="brand"><img class="brand-mono" src="brand-mono.png" alt="LifeMax" width="88" height="47"><div><div class="brand-name">LifeMax</div>' +
      '<div class="brand-sub">' + T('بيانات محفوظة على جهازك') + '</div></div></div>' +
      '<nav class="nav">' + nav + '</nav>' +
      '<div class="nav-spacer"></div>' +
      '<div class="side-foot">' +
      '<div class="side-user"><div class="avatar">' + esc(initials) + '</div>' +
      '<div style="min-width:0"><div style="font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(p.name || '—') + '</div>' +
      '<div class="tiny dim" id="save-flag">' + T('تم الحفظ') + '</div></div></div>' +
      '<button class="nav-item" data-act="theme-toggle">' + ico(resolvedTheme() === 'dark' ? 'sun' : 'moon') + '<span>' + (resolvedTheme() === 'dark' ? T('الوضع الفاتح') : T('الوضع الداكن')) + '</span></button>' +
      '<button class="nav-item" data-act="lang-toggle">' + ico('globe') + '<span>' + (lang === 'ar' ? 'English' : 'العربية') + '</span></button>' +
      (p.passcode ? '<button class="nav-item" data-act="lock-now">' + ico('lock') + '<span>' + T('قفل الآن') + '</span></button>' : '') +
      '</div></aside>' +
      '<div>' +
      '<header class="topbar"><div class="brand-stack"><img class="brand-mono" src="brand-mono.png" alt="LifeMax" width="56" height="30">' +
      '<div class="tb-title">LifeMax</div></div>' +
      '<div class="row" style="gap:4px">' +
      '<button class="icon-btn assist-btn" data-act="go" data-to="/assistant" title="' + T('المساعد') + '" aria-label="' + esc(T('المساعد')) + '">' + ico('sparkle') + '</button>' +
      '<button class="icon-btn" data-act="theme-toggle" title="' + T('تبديل المظهر') + '">' + ico(resolvedTheme() === 'dark' ? 'sun' : 'moon') + '</button>' +
      '<button class="icon-btn" data-act="lang-toggle" title="Language">' + ico('globe') + '</button>' +
      (p.passcode ? '<button class="icon-btn" data-act="lock-now">' + ico('lock') + '</button>' : '') +
      '</div></header>' +
      '<main class="main"><div class="wrap">' + view + '</div></main>' +
      '</div>' +
      (state.route.name === 'assistant' ? '' :
        '<button class="fab-assist" data-act="go" data-to="/assistant" aria-label="' + esc(T('المساعد')) + '" title="' + esc(T('المساعد')) + '">' + ico('sparkle', 22) + '</button>') +
      '<nav class="tabbar">' + tabs + '</nav>' +
      '</div>';
  }

  /* ---------------- gate / lock ---------------- */
  function gateHTML() {
    return '<div class="gate"><div class="gate-card">' +
      '<img class="gate-mark brand-mono" src="brand-mono.png" alt="LifeMax" width="132" height="70">' +
      '<h1>LifeMax</h1>' +
      '<p class="lead">' + T('نظامك الشخصي للمهام والتخطيط. بياناتك بتتحفظ على جهازك، ومفيش سيرفر بيشوفها.') + '</p>' +
      '<form id="gate-form">' +
      '<div class="form-grid">' +
      '<div class="field"><label>' + T('اسمك') + '</label><input class="input" name="name" required maxlength="40" autocomplete="given-name" value="' + esc(state.ui.gateName || '') + '" placeholder="' + T('اكتب اسمك') + '"></div>' +
      '<div class="field"><label>' + T('اللغة') + '</label>' +
      '<div class="seg" data-seg="lang"><button type="button" data-act="gate-lang" data-val="ar" class="is-on">العربية</button><button type="button" data-act="gate-lang" data-val="en">English</button></div></div>' +
      '<div class="field"><label>' + T('رمز اختياري (٤ أرقام أو أكثر)') + '</label><input class="input" name="pass" type="password" inputmode="numeric" autocomplete="new-password" maxlength="24"></div>' +
      '<div class="field"><label>' + T('تأكيد الرمز') + '</label><input class="input" name="pass2" type="password" inputmode="numeric" autocomplete="new-password" maxlength="24"></div>' +
      '</div>' +
      '<div id="gate-err" class="small" style="color:var(--bad);margin-top:10px;min-height:18px"></div>' +
      '<button class="btn primary block" type="submit" style="margin-top:8px">' + T('ابدأ') + '</button>' +
      '</form>' +
      '<div class="gate-foot">' + T('الرمز بيقفل التطبيق على الجهاز ده بس. الحساب على أكتر من جهاز محتاج سيرفر — التحويل جاهز في الخطة.') + '</div>' +
      '</div></div>';
  }

  function lockHTML() {
    return '<div class="gate"><div class="gate-card" style="max-width:360px">' +
      '<img class="gate-mark" src="brand-mark.png" alt="AH" width="54" height="54">' +
      '<h1>' + T('أدخل الرمز للمتابعة') + '</h1>' +
      '<p class="lead">' + esc((state.db.profile.name || '')) + '</p>' +
      '<form id="lock-form">' +
      '<input class="input" name="pass" type="password" inputmode="numeric" autocomplete="current-password" maxlength="24" autofocus style="text-align:center;letter-spacing:.4em;font-size:18px">' +
      '<div id="lock-err" class="small" style="color:var(--bad);margin-top:8px;min-height:18px"></div>' +
      '<button class="btn primary block" type="submit" style="margin-top:6px">' + T('دخول') + '</button>' +
      '</form></div></div>';
  }

  /* ---------------- UI primitives ---------------- */
  function ring(pct, opts) {
    opts = opts || {};
    var size = opts.size || 84, stroke = opts.stroke || 7;
    var r = (size - stroke) / 2, c = 2 * Math.PI * r;
    var v = Math.max(0, Math.min(100, Math.round(pct || 0)));
    var dash = c * v / 100;
    var label = opts.label != null ? opts.label : v + '%';
    var cap = opts.cap ? '<div class="ring-cap">' + esc(opts.cap) + '</div>' : '';
    return '<div class="ring-wrap" style="width:' + size + 'px;height:' + size + 'px">' +
      '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" style="transform:rotate(-90deg)">' +
      '<circle class="ring-track" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke-width="' + stroke + '"/>' +
      (v > 0 ? '<circle class="ring-fill" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke-width="' + stroke + '" stroke-linecap="round" stroke-dasharray="' + dash + ' ' + (c - dash) + '"/>' : '') +
      '</svg>' +
      '<div class="ring-center"><div><div class="ring-big num">' + esc(label) + '</div>' + cap + '</div></div>' +
      '</div>';
  }
  App.ring = ring;

  function bars(data, opts) {
    opts = opts || {};
    var w = opts.w || 260, h = opts.h || 74, gap = 6;
    var n = data.length || 1;
    var bw = (w - gap * (n - 1)) / n;
    var max = Math.max(1, Math.max.apply(null, data.map(function (d) { return d.value; })));
    var barsHTML = data.map(function (d, i) {
      var bh = Math.max(2, Math.round((d.value / max) * (h - 16)));
      var x = i * (bw + gap);
      var y = h - bh;
      return '<rect class="bar' + (d.hot ? ' hot' : '') + (d.done ? ' done' : '') + (d.late ? ' late' : '') + '" x="' + x + '" y="' + y + '" width="' + bw + '" height="' + bh + '" rx="3"></rect>' +
        (d.label ? '<text x="' + (x + bw / 2) + '" y="' + (h + 10) + '" text-anchor="middle">' + esc(d.label) + '</text>' : '');
    }).join('');
    return '<svg class="chart" viewBox="0 0 ' + w + ' ' + (h + 14) + '" preserveAspectRatio="none" style="height:' + (h + 14) + 'px">' + barsHTML + '</svg>';
  }
  App.bars = bars;

  function bdi(x) { return '<bdi>' + esc(x) + '</bdi>'; }
  App.bdi = bdi;
  // a/b ratios: isolate so "2/3" keeps its order inside Arabic text
  function ratio(a, b) { return '\u2066' + a + '/' + b + '\u2069'; }
  App.ratio = ratio;

  function dur(min) {
    min = Number(min) || 0;
    if (!min) return '<span dir="ltr" class="num">—</span>';
    var h = Math.floor(min / 60), m = min % 60;
    var txt = lang === 'en'
      ? ((h ? h + 'h ' : '') + (m ? m + 'm' : '')).trim()
      : L.fmtDuration(min);
    return '<span dir="ltr" class="num">' + esc(txt) + '</span>';
  }
  App.dur = dur;

  function emptyState(icon, title, sub, action) {
    return '<div class="empty"><div class="empty-ico">' + ico(icon, 21) + '</div>' +
      '<b>' + esc(title) + '</b><p>' + esc(sub || '') + '</p>' + (action || '') + '</div>';
  }
  App.emptyState = emptyState;

  function chip(text, cls, icon) {
    return '<span class="chip ' + (cls || '') + '">' + (icon ? ico(icon, 12) : '') + esc(text) + '</span>';
  }
  App.chip = chip;

  /* ---------------- modal ---------------- */
  function openModal(html) {
    var root = $('#modal-root');
    root.innerHTML = '<div class="overlay" data-act="overlay"><div class="modal" role="dialog" aria-modal="true">' + html + '</div></div>';
    document.body.style.overflow = 'hidden';
    var first = root.querySelector('input,textarea,select,button');
    if (first && window.matchMedia('(min-width:861px)').matches) setTimeout(function () { first.focus(); }, 40);
  }
  function closeModal() {
    $('#modal-root').innerHTML = '';
    document.body.style.overflow = '';
    state.ui.editor = null;
  }
  App.openModal = openModal; App.closeModal = closeModal;

  /* ---------------- drag & drop (pointer based, works on touch) ---------------- */
  var drag = null;
  function dragStart(e) {
    var handle = e.target.closest('[data-drag]');
    if (!handle) return;
    var row = handle.closest('[data-task-id]');
    if (!row) return;
    e.preventDefault();
    drag = { id: row.dataset.taskId, row: row, x: e.clientX, y: e.clientY, active: false, target: null };
    document.addEventListener('pointermove', dragMove, { passive: false });
    document.addEventListener('pointerup', dragEnd);
    document.addEventListener('pointercancel', dragEnd);
  }
  function dragMove(e) {
    if (!drag) return;
    if (!drag.active) {
      if (Math.abs(e.clientY - drag.y) + Math.abs(e.clientX - drag.x) < 7) return;
      drag.active = true;
      drag.row.classList.add('is-dragging');
      document.body.style.userSelect = 'none';
    }
    e.preventDefault();
    var el = document.elementFromPoint(e.clientX, e.clientY);
    if (!el) return;
    var dayCol = el.closest('[data-drop-day]');
    var rowEl = el.closest('[data-task-id]');
    $$('.drop-target').forEach(function (n) { n.classList.remove('drop-target'); });
    if (dayCol) { dayCol.classList.add('drop-target'); drag.target = { type: 'day', el: dayCol, day: dayCol.dataset.dropDay }; }
    else if (rowEl && rowEl.dataset.taskId !== drag.id) { rowEl.classList.add('drop-target'); drag.target = { type: 'row', el: rowEl, id: rowEl.dataset.taskId }; }
    else drag.target = null;
  }
  function dragEnd() {
    document.removeEventListener('pointermove', dragMove);
    document.removeEventListener('pointerup', dragEnd);
    document.removeEventListener('pointercancel', dragEnd);
    if (!drag) return;
    var d = drag; drag = null;
    document.body.style.userSelect = '';
    if (d.row) d.row.classList.remove('is-dragging');
    $$('.drop-target').forEach(function (n) { n.classList.remove('drop-target'); });
    if (!d.active || !d.target) return;
    var task = getTask(d.id);
    if (!task) return;
    if (d.target.type === 'day') {
      if (task.date === d.target.day) return;
      task.date = d.target.day;
      task.updatedAt = isoNow();
      renumber(task.date); renumber(d.target.day === task.date ? task.date : null);
      save();
      render();
      toast(T('تم النقل إلى ') + fmtShort(task.date));
    } else {
      var other = getTask(d.target.id);
      if (!other) return;
      if (other.date !== task.date) {
        task.date = other.date;
        renumber(task.date);
        save(); render(); return;
      }
      var list = L.sortTasks(state.db.tasks.filter(function (t) { return t.date === task.date; }));
      var from = list.findIndex(function (t) { return t.id === task.id; });
      var to = list.findIndex(function (t) { return t.id === other.id; });
      if (from < 0 || to < 0) return;
      list.splice(to, 0, list.splice(from, 1)[0]);
      list.forEach(function (t, i) { t.order = i; });
      save(); render();
    }
  }
  function renumber(day) {
    if (!day) return;
    L.sortTasks(state.db.tasks.filter(function (t) { return t.date === day; })).forEach(function (t, i) { t.order = i; });
  }

  /* ---------------- data helpers ---------------- */
  function getTask(id) { return state.db.tasks.filter(function (t) { return t.id === id; })[0] || null; }
  function delTask(id) {
    state.db.tasks = state.db.tasks.filter(function (t) { return t.id !== id; });
    save();
  }
  function weekObj(key) {
    var wk = L.weekStartKey(key, state.db.profile.weekStart);
    if (!state.db.weeks[wk]) state.db.weeks[wk] = { objective: '', review: {} };
    return { key: wk, obj: state.db.weeks[wk] };
  }
  function monthObj(mk) {
    if (!state.db.months[mk]) state.db.months[mk] = { goals: [], review: {} };
    var m = state.db.months[mk];
    m.goals = Array.isArray(m.goals) ? m.goals : [];
    m.review = m.review || {};
    return m;
  }
  App.getTask = getTask; App.delTask = delTask; App.weekObj = weekObj; App.monthObj = monthObj;
  App.isoNow = isoNow; App.nowMin = nowMin;

  /* ---------------- repeating tasks ----------------
     One live occurrence at a time. Marking a repeating task done keeps that
     finished copy in its day (so the day's stats and history stay true) and
     creates the next occurrence in the same series. Nothing is generated on
     load, so opening the app twice can never duplicate an occurrence.        */
  var REP_TYPES = { none: 'مرة واحدة', daily: 'يومي', weekly: 'أسبوعي', monthly: 'شهري', weekdays: 'أيام معينة من الأسبوع' };
  var DOW_FULL = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  function dayDiff(a, b) {
    function ms(k) { var p = String(k).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]).getTime(); }
    return Math.round((ms(a) - ms(b)) / 864e5);
  }
  var Recur = {
    TYPES: REP_TYPES,
    DAY_NAMES: DOW_FULL,
    WEEK: [6, 0, 1, 2, 3, 4, 5],          // Saturday first, the week he uses
    rule: function (t) {
      var r = t && t.repeat;
      if (!r || !r.type || r.type === 'none' || !REP_TYPES[r.type]) return null;
      var days = [];
      if (Array.isArray(r.days)) days = r.days.map(Number).filter(function (d) { return d >= 0 && d <= 6; });
      if (r.type === 'weekdays' && !days.length) return null;
      return { type: r.type, days: days, anchorDay: Number(r.anchorDay) || null };
    },
    isRecurring: function (t) { return !!Recur.rule(t); },
    normalize: function (t) {
      if (!t) return t;
      var r = Recur.rule(t);
      if (!r) { t.repeat = null; return t; }
      var keep = { type: r.type, days: r.days };
      if (r.anchorDay) keep.anchorDay = r.anchorDay;
      t.repeat = keep;
      if (!t.seriesId) t.seriesId = t.id || L.uid('r');
      return t;
    },
    normalizeAll: function (tasks) { (tasks || []).forEach(function (t) { Recur.normalize(t); }); },
    label: function (t) {
      var r = Recur.rule(t);
      if (!r) return '';
      // short form for the task card; the editor select spells it out
      return r.type === 'weekdays' ? T('أيام معينة') : T(REP_TYPES[r.type]);
    },
    daysText: function (t) {
      var r = Recur.rule(t);
      if (!r || r.type !== 'weekdays') return '';
      return Recur.WEEK.filter(function (d) { return r.days.indexOf(d) >= 0; })
        .map(function (d) { return T(DOW_FULL[d]); }).join('، ');
    },
    hint: function (t) {
      var r = Recur.rule(t);
      if (!r) return '';
      if (r.type === 'weekdays') return Recur.daysText(t);
      return Recur.label(t);
    },
    // the occurrence after fromKey
    next: function (fromKey, r) {
      if (!fromKey || !r) return null;
      if (r.type === 'daily') return L.addDays(fromKey, 1);
      if (r.type === 'weekly') return L.addDays(fromKey, 7);
      if (r.type === 'monthly') {
        var p = String(fromKey).split('-').map(Number);
        var y = p[0], m = p[1] - 1, d = Number(r.anchorDay) || p[2];
        var nm = m + 1, ny = y;
        if (nm > 11) { nm = 0; ny = y + 1; }
        var lastDay = new Date(ny, nm + 1, 0).getDate();
        var nd = Math.min(d, lastDay);
        return ny + '-' + ('0' + (nm + 1)).slice(-2) + '-' + ('0' + nd).slice(-2);
      }
      if (r.type === 'weekdays') {
        for (var i = 1; i <= 21; i++) {
          var k = L.addDays(fromKey, i);
          if (r.days.indexOf(L.weekdayOf(k)) >= 0) return k;
        }
      }
      return null;
    },
    // create the next occurrence of a repeating task (idempotent per series+date)
    spawn: function (t) {
      var r = Recur.rule(t);
      if (!r || !t || !t.date) return null;
      if (!t.seriesId) t.seriesId = t.id || L.uid('r');
      var next = Recur.next(t.date, r);
      if (!next) return null;
      var db = state.db;
      var same = (db.tasks || []).filter(function (x) { return x.seriesId === t.seriesId && x.date === next; })[0];
      if (same) { t.nextId = same.id; return same; }
      var delta = dayDiff(next, t.date);
      var child = {
        id: L.uid('t'), title: t.title, category: t.category || 'work', priority: t.priority || 'medium',
        date: next, start: t.start || '', end: t.end || '',
        estimateMin: t.estimateMin || '', actualMin: '',
        deadline: t.deadline ? L.addDays(t.deadline, delta) : '',
        notes: t.notes || '', goalId: t.goalId || '', lifeGoalId: t.lifeGoalId || '',
        subtasks: (t.subtasks || []).map(function (s) { return { id: L.uid('s'), title: s.title, done: false }; }),
        reminder: (t.reminder && t.reminder.at) ? { at: t.reminder.at, lead: Number(t.reminder.lead) || 0, notifiedAt: null } : null,
        status: 'todo', createdAt: isoNow(), order: t.order == null ? 0 : t.order,
        deferCount: 0, repeat: { type: r.type, days: r.days.slice() }, seriesId: t.seriesId, prevId: t.id
      };
      if (r.anchorDay) child.repeat.anchorDay = r.anchorDay;
      db.tasks.push(child);
      t.nextId = child.id;
      return child;
    },
    // undoing a completion takes back the copy it created, if nobody touched it
    removeNext: function (t) {
      if (!t || !t.nextId) return false;
      var db = state.db;
      var child = (db.tasks || []).filter(function (x) { return x.id === t.nextId; })[0];
      t.nextId = null;
      if (!child) return false;
      if (child.status !== 'todo' || child.completedAt || child.nextId) return false;
      db.tasks = db.tasks.filter(function (x) { return x.id !== child.id; });
      return true;
    },
    afterStatus: function (t) {
      if (!t) return null;
      if (t.status === 'done') return Recur.isRecurring(t) ? Recur.spawn(t) : null;
      Recur.removeNext(t);
      return null;
    },
    // an open repeating task whose date has passed moves to its current occurrence,
    // so the day list always shows today's one (and nothing piles up as overdue)
    roll: function (today) {
      var db = state.db, moved = 0;
      (db.tasks || []).forEach(function (t) {
        var r = Recur.rule(t);
        if (!r || !t.date || t.date >= today || !L.isOpen(t)) return;
        var next = t.date, guard = 0;
        while (next < today && guard++ < 400) {
          var n2 = Recur.next(next, r);
          if (!n2 || n2 === next) break;
          next = n2;
        }
        if (next !== t.date && next >= today) {
          t.date = next;
          if (t.reminder) t.reminder.notifiedAt = null;
          t.updatedAt = isoNow();
          moved++;
        }
      });
      return moved;
    }
  };
  App.recur = Recur;
  App.migrate = migrate;

  /* ---------------- global events ---------------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.dataset.act;
    if (act === 'overlay' && e.target === el) { closeModal(); return; }
    if (App.actions[act]) { e.preventDefault(); App.actions[act](el, e); }
  });

  document.addEventListener('pointerdown', dragStart, { passive: false });

  window.addEventListener('hashchange', render);

  /* ---------------- after render ---------------- */
  function afterRender() {
    var g = $('#gate-form');
    if (g) {
      g.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(g);
        var name = String(fd.get('name') || '').trim();
        var p1 = String(fd.get('pass') || ''), p2 = String(fd.get('pass2') || '');
        var err = $('#gate-err');
        if (!name) { err.textContent = T('اكتب اسمك'); return; }
        if (p1 && p1.length < 4) { err.textContent = T('رمز قصير'); return; }
        if (p1 !== p2) { err.textContent = T('الرمز لا يطابق'); return; }
        var db = state.db || defaultDB(name);
        db.profile.name = name;
        db.profile.onboarded = true;
        state.db = db;
        var done = function () {
          save({ silent: true });
          state.locked = false;
          App.go('/dashboard');
          render();
        };
        if (p1) {
          var salt = randHex(16);
          hashPass(p1, salt).then(function (h) {
            db.profile.passcode = { salt: salt, hash: h, at: isoNow() };
            done();
          });
        } else done();
      });
    }
    var lf = $('#lock-form');
    if (lf) {
      lf.addEventListener('submit', function (e) {
        e.preventDefault();
        var val = String(new FormData(lf).get('pass') || '');
        var pc = state.db.profile.passcode;
        hashPass(val, pc.salt).then(function (h) {
          if (h === pc.hash) { state.locked = false; render(); }
          else { $('#lock-err').textContent = T('رمز غلط'); }
        });
      });
      var inp = lf.querySelector('input');
      if (inp) setTimeout(function () { inp.focus(); }, 60);
    }
  }
  App.afterRender = afterRender;

  /* live-bound inputs: write straight into the db, no re-render */
  function bindLive() {
    var NUM_SEL = 'input[type="number"],input[inputmode="numeric"],input[inputmode="decimal"],input[data-num]';
    function fixDigits(el) {
      if (!el || !el.matches || !el.matches(NUM_SEL)) return;
      var conv = toDigits(el.value);
      if (conv === el.value) return;
      var pos = el.selectionStart;
      el.value = conv;
      try { el.setSelectionRange(pos, pos); } catch (err) { }
    }
    document.addEventListener('input', function (e) { fixDigits(e.target); }, true);
    document.addEventListener('change', function (e) { fixDigits(e.target); }, true);
    document.addEventListener('blur', function (e) { fixDigits(e.target); }, true);
    document.addEventListener('input', function (e) {
      var el = e.target.closest('[data-live]');
      if (!el) return;
      setPath(el.dataset.live, el.value, el);
    });
    document.addEventListener('change', function (e) {
      var el = e.target.closest('[data-live]');
      if (!el) return;
      setPath(el.dataset.live, el.value, el);
    });
  }
  function setPath(path, value, el) {
    // path examples: reviews.2026-12-23.a1  |  weeks.2026-12-19.objective
    var parts = path.split('.');
    var obj = state.db;
    for (var i = 0; i < parts.length - 1; i++) {
      if (obj[parts[i]] == null) obj[parts[i]] = {};
      obj = obj[parts[i]];
    }
    obj[parts[parts.length - 1]] = value;
    save({ silent: true });
    if (el && el.dataset.liveFlag) {
      var flag = $('#' + el.dataset.liveFlag);
      if (flag) { flag.textContent = '✓'; flag.style.opacity = '1'; setTimeout(function () { flag.style.opacity = '.4'; }, 1200); }
    }
  }
  App.setPath = setPath;


  /* ---------------- service worker: offline + self-update ---------------- */
  var wantReload = false;
  function showUpdateBar(reg) {
    if ($('#update-bar')) return;
    var bar = document.createElement('div');
    bar.id = 'update-bar';
    bar.className = 'update-bar';
    bar.innerHTML = '<div class="small">' + esc(T('فيه نسخة جديدة من التطبيق')) + '</div>' +
      '<div class="row" style="gap:8px">' +
      '<button class="btn sm primary" id="update-now">' + T('تحديث') + '</button>' +
      '<button class="btn sm ghost" id="update-later">' + T('بعدين') + '</button></div>';
    document.body.appendChild(bar);
    var now = $('#update-now'), later = $('#update-later');
    if (now) now.addEventListener('click', function () {
      wantReload = true;
      if (reg && reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      else location.reload();
    });
    if (later) later.addEventListener('click', function () { bar.remove(); });
  }
  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    var secure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (!secure) return;
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      if (reg.waiting) showUpdateBar(reg);
      reg.addEventListener('updatefound', function () {
        var nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', function () {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) showUpdateBar(reg);
        });
      });
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') { try { reg.update(); } catch (e) { } }
      });
    }).catch(function () { });
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (wantReload) location.reload();
    });
  }
  App.registerSW = registerSW;

  // tapping a reminder notification asks the app to open that task
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', function (e) {
      if (e.data && e.data.type === 'OPEN_TASK' && e.data.taskId) {
        var t = App.getTask(e.data.taskId);
        if (t && App.openEditor) App.openEditor(t);
      }
    });
  }

  /* ---------------- boot ---------------- */
  App.boot = function () {
    bindLive();
    var db = load();
    if (!db) { state.db = defaultDB(''); state.db.profile.onboarded = false; }
    else {
      state.db = db;
      state.locked = !!(db.profile.passcode && db.profile.onboarded);
    }
    state.ui.calMonth = L.monthKey(L.todayKey());
    state.ui.reviewDay = L.todayKey();
    try { if (state.db && state.db.tasks && Recur.roll(L.todayKey())) save({ silent: true }); } catch (e) { }
    render();
    registerSW();
    Reminders.start();
    if (App.timer) setInterval(App.timer.tick, 1000);
  };



  /* ---------------- optional AI assistant (off by default) ---------------- */
  var AI = {
    cfg: function () {
      var c = (state.db.settings && state.db.settings.ai) || {};
      return { enabled: !!c.enabled, key: String(c.key || '').trim(), model: String(c.model || 'gemini-3.5-flash-lite') };
    },
    ready: function () {
      var c = AI.cfg();
      return c.enabled && !!c.key && navigator.onLine !== false;
    },
    // (no data summarizer on purpose: nothing but the typed question is sent)
    endpoint: function (model) {
      return 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model || AI.cfg().model) + ':generateContent';
    },
    // the exact request the app sends (no key), shown in Settings so it can be checked
    describe: function () {
      var c = AI.cfg();
      return {
        method: 'POST',
        url: AI.endpoint(c.model),
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': '<المفتاح>' },
        body: { contents: [{ parts: [{ text: '<سؤالك>' }] }] },
        model: c.model
      };
    },
    MODELS: ['gemini-3.5-flash-lite', 'gemini-flash-lite-latest', 'gemini-flash-latest'],
    SEARCH_MODELS: ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-flash-latest', 'gemini-2.5-flash'],
    ask: function (question, opts) {
      opts = opts || {};
      var wantSearch = !!opts.search;
      var c = AI.cfg();
      function buildPrompt(search) {
        if (search) {
          return 'أنت مساعد عملي. استخدم البحث في جوجل وابحث فعليًا عن اللي المستخدم طالبه. ' +
            'لما يطلب فيديوهات أو لينكات: ارجع لينكات حقيقية من نتايج البحث مع عنوان كل واحد، ' +
            'ومن غير ما تخترع أي لينك. متذكرش عدد محدد (زي «٣ فيديوهات») — التطبيق بيعرض اللينكات وبيعدّها لوحده. ' +
            'ردك بالعربي المصري وقصير.\n\n' +
            'سؤال المستخدم: ' + question;
        }
        return 'أنت مساعد شخصي مصري عملي. ردك بالعربي المصري، قصير ومفيد. ' +
          'لو السؤال محتاج بيانات شخصية مش عندك، قول إنك مش شايف بياناته واقترح يسأل المساعد المحلي جوه التطبيق.\n\n' +
          'سؤال المستخدم: ' + question;
      }
      var prompt = buildPrompt(wantSearch);
      var meta = { model: c.model, url: '', status: 0, message: '' };
      if (!navigator.onLine) {
        meta.message = 'الجهاز أوفلاين (navigator.onLine = false)';
        return Promise.reject(Object.assign(new Error(meta.message), meta));
      }
      // configured model first, then the fallbacks (each model has its own quota).
      // when we need search results, walk the search-capable list instead and stop at the
      // first model that actually returns grounding data.
      var list = wantSearch
        ? [c.model].concat(AI.SEARCH_MODELS.filter(function (m) { return m !== c.model; })).slice(0, 3)
        : [c.model].concat(AI.MODELS.filter(function (m) { return m !== c.model; }));

      function buildBody(model, useSearch) {
        var promptText = buildPrompt(useSearch);
        var gen = { maxOutputTokens: 1200 };
        if (/^gemini-3/.test(model) && model.indexOf('lite') < 0) gen.thinkingConfig = { thinkingBudget: 0 };
        var body = { contents: [{ parts: [{ text: promptText }] }], generationConfig: gen };
        if (useSearch) body.tools = [{ google_search: {} }];
        return JSON.stringify(body);
      }

      function oneCall(model, useSearch, triesLeft) {
        var url = AI.endpoint(model);
        return fetch(url, {
          method: 'POST', mode: 'cors', credentials: 'omit', cache: 'no-store',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': c.key },
          body: buildBody(model, useSearch)
        }).then(function (res) {
          if (res.status === 503 && triesLeft > 0) {
            return new Promise(function (r) { setTimeout(r, 900); }).then(function () { return oneCall(model, useSearch, triesLeft - 1); });
          }
          return res.text().then(function (raw) {
            if (!res.ok) {
              var msg = raw || ('HTTP ' + res.status);
              try { var j = JSON.parse(raw); if (j && j.error && j.error.message) msg = j.error.message; } catch (e) { }
              var err = new Error(msg);
              err.status = res.status; err.url = url; err.model = model; err.raw = raw; err.searched = useSearch;
              throw err;
            }
            var parsed = null;
            try { parsed = JSON.parse(raw); } catch (e) { }
            if (!parsed) { var e2 = new Error('رد مش JSON'); e2.status = res.status; e2.url = url; e2.model = model; throw e2; }
            var cand = (parsed.candidates && parsed.candidates[0]) || null;
            var txt = cand && cand.content && cand.content.parts && cand.content.parts[0] && cand.content.parts[0].text;
            var gm = cand && cand.groundingMetadata;
            var links = [];
            var seen = {};
            function addLink(uri, title) {
              if (!uri || seen[uri]) return;
              seen[uri] = 1;
              var t = String(title || '').replace(/\s*[-|\u2013]\s*YouTube\s*$/i, '').trim();
              links.push({ uri: uri, title: t || uri, host: (function (u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } })(uri) });
            }
            if (gm && gm.groundingChunks) {
              gm.groundingChunks.forEach(function (ch) { var w = (ch && ch.web) || {}; addLink(w.uri, w.title); });
            }
            // some responses cite sources here instead
            var cites = (cand && cand.citationMetadata && cand.citationMetadata.citationSources) || [];
            cites.forEach(function (cs) { addLink(cs && cs.uri, cs && cs.title); });
            var searched = !!(gm && ((gm.webSearchQueries && gm.webSearchQueries.length) || (gm.groundingChunks && gm.groundingChunks.length)));
            if (!txt && !links.length) {
              var e3 = new Error('رد فاضي' + (parsed.promptFeedback ? ' · ' + JSON.stringify(parsed.promptFeedback).slice(0, 160) : ''));
              e3.status = res.status; e3.url = url; e3.model = model;
              throw e3;
            }
            return { text: String(txt || '').trim(), links: links, grounded: !!(gm && gm.groundingChunks && gm.groundingChunks.length), searched: useSearch, searchRan: searched, model: model };
          });
        });
      }

      function isQuota(err) { return err && (err.status === 429 || err.status === 403); }

      // per model: try (with search if asked) -> if quota, retry once without search -> then next model
      var bestText = null;
      function step(i, keep) {
        if (keep && !bestText) bestText = keep;
        if (i >= list.length) {
          if (wantSearch && bestText) return bestText;   // no model searched: give the text back honestly
          var e = new Error(meta.message || 'كل الموديلات رجّعت خطأ');
          e.status = meta.status; e.model = meta.model; e.url = meta.url; e.quota = true;
          throw e;
        }
        var model = list[i];
        return oneCall(model, wantSearch, 1).then(function (res) {
          if (wantSearch && res && !res.grounded && !res.links.length) {
            // this model answered without searching: ask it once more, then try the next model
            return oneCall(model, true, 0).then(function (res2) {
              if (res2 && (res2.grounded || (res2.links && res2.links.length))) return res2;
              return step(i + 1, res2 || res);
            }).catch(function () { return step(i + 1, res); });
          }
          return res;
        }).catch(function (err) {
          if (err.status) { meta.status = err.status; meta.model = model; meta.url = err.url; meta.message = err.message; }
          if (isQuota(err)) {
            // grounding may be what pushed it over: retry the same question without search
            if (wantSearch && err.searched) {
              return oneCall(model, false, 0).catch(function (err2) {
                if (err2.status) { meta.status = err2.status; meta.message = err2.message; }
                if (isQuota(err2)) return step(i + 1);
                throw err2;
              });
            }
            return step(i + 1);
          }
          throw err;
        });
      }

      return Promise.resolve().then(function () { return step(0); }).catch(function (err) {
        if (!err.status) {
          err.status = 0;
          err.message = err.message === 'Failed to fetch' || !err.message
            ? 'المتصفح رفض الطلب قبل ما يوصل (شبكة أو CORS)'
            : err.message;
        }
        err.url = err.url || meta.url;
        err.model = err.model || meta.model;
        err.quota = isQuota(err) || !!err.quota;
        throw err;
      });
    }
  };
  App.ai = AI;


  /* ---------------- task timer (real time, survives app close) ---------------- */
  var Timer = {
    running: function () { return state.db.timer && state.db.timer.taskId ? state.db.timer : null; },
    elapsedMs: function () {
      var r = Timer.running();
      if (!r) return 0;
      var started = new Date(r.startedAt).getTime();
      if (isNaN(started)) return 0;
      return Math.max(0, Date.now() - started);
    },
    task: function () {
      var r = Timer.running();
      return r ? getTask(r.taskId) : null;
    },
    start: function (taskId) {
      var t = getTask(taskId);
      if (!t) return;
      if (Timer.running() && state.db.timer.taskId !== taskId) Timer.stop(true);
      state.db.timer = { taskId: taskId, startedAt: isoNow() };
      save();
      render();
      toast(T('المؤقت شغال على') + ': ' + t.title);
    },
    stop: function (silent) {
      var r = Timer.running();
      if (!r) return 0;
      var ms = Timer.elapsedMs();
      var mins = Math.max(1, Math.round(ms / 60000));
      var t = getTask(r.taskId);
      if (t) {
        t.actualMin = (Number(t.actualMin) || 0) + mins;
        t.timeLog = (t.timeLog || []).concat([{ from: r.startedAt, to: isoNow(), min: mins }]);
      }
      state.db.timer = null;
      save();
      if (!silent) { render(); toast(T('اتسجل') + ' ' + L.fmtDuration(mins)); }
      return mins;
    },
    toggle: function (taskId) {
      if (Timer.running() && state.db.timer.taskId === taskId) Timer.stop(false);
      else Timer.start(taskId);
    },
    // live clock in the UI: only the running chip text changes, no re-render
    tick: function () {
      var els = document.querySelectorAll('[data-timer-live]');
      if (!els.length) return;
      var ms = Timer.elapsedMs();
      var s = Math.floor(ms / 1000);
      var txt = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
      Array.prototype.forEach.call(els, function (el) { el.textContent = txt; });
    }
  };
  App.timer = Timer;

  /* ---------------- task reminders ---------------- */
  var REM_LEADS = [0, 10, 30, 60, 1440];
  function remWhen(t) {
    if (!t || !t.reminder || !t.reminder.at || !t.date) return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t.date), hm = /^(\d{1,2}):(\d{2})$/.exec(t.reminder.at);
    if (!m || !hm) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3], +hm[1], +hm[2], 0, 0);
    if (isNaN(d.getTime())) return null;
    return new Date(d.getTime() - (Number(t.reminder.lead) || 0) * 60000);
  }
  var Reminders = {
    when: remWhen,
    leads: REM_LEADS,
    upcoming: function (days) {
      var now = Date.now(), lim = now + (days || 2) * 864e5, out = [];
      (state.db.tasks || []).forEach(function (t) {
        if (t.status === 'done') return;
        var w = remWhen(t);
        if (!w) return;
        if (w.getTime() < now - 12 * 36e5 || w.getTime() > lim) return;
        out.push({ task: t, when: w });
      });
      out.sort(function (a, b) { return a.when - b.when; });
      return out;
    },
    due: function () {
      var now = Date.now(), out = [];
      (state.db.tasks || []).forEach(function (t) {
        if (t.status === 'done') return;
        var w = remWhen(t);
        if (!w || (t.reminder && t.reminder.notifiedAt)) return;
        if (w.getTime() <= now && now - w.getTime() < 12 * 36e5) out.push({ task: t, when: w });
      });
      return out;
    },
    canNotify: function () {
      return ('Notification' in window) && Notification.permission === 'granted';
    },
    notifyState: function () {
      if (!('Notification' in window)) return 'unsupported';
      return Notification.permission;
    },
    ask: function () {
      if (!('Notification' in window)) return;
      if (Notification.permission !== 'default') return;
      try { Notification.requestPermission().catch(function () { }); } catch (e) { }
    },
    fire: function (item) {
      var t = item.task;
      var title = T('تذكير') + ': ' + t.title;
      var body = (t.start ? t.start + (t.end ? ' – ' + t.end : '') + ' · ' : '') + fmtDate(t.date, { weekday: 'long', day: 'numeric', month: 'long' });
      if (Reminders.canNotify() && navigator.serviceWorker && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready.then(function (reg) {
          try {
            reg.showNotification(title, {
              body: body, tag: t.id, icon: './icon-512.png', badge: './favicon-32.png',
              dir: 'rtl', lang: 'ar', data: { taskId: t.id }
            });
          } catch (e) { }
        }).catch(function () { });
      }
      if (!document.hidden) Reminders.banner(item, body);
    },
    banner: function (item, body) {
      var t = item.task;
      var root = document.getElementById('toast-root') || document.body;
      var el = document.createElement('div');
      el.className = 'rem-banner';
      el.innerHTML = '<div class="rem-banner-head">' + ico('bell', 16) + '<b>' + esc(T('تذكير')) + '</b></div>' +
        '<div class="rem-banner-title">' + esc(t.title) + '</div>' +
        '<div class="tiny dim" style="margin-top:2px">' + esc(body) + '</div>' +
        '<div class="row" style="margin-top:8px;gap:8px">' +
        '<button class="btn sm primary" data-act="edit-task" data-id="' + t.id + '">' + esc(T('افتح المهمة')) + '</button>' +
        '<button class="btn sm ghost" data-act="rem-dismiss">' + esc(T('تم')) + '</button></div>';
      el.querySelector('[data-act="rem-dismiss"]').addEventListener('click', function () { el.remove(); });
      el.querySelector('[data-act="edit-task"]').addEventListener('click', function () { el.remove(); });
      root.appendChild(el);
      setTimeout(function () { if (el.parentNode) el.remove(); }, 45000);
    },
    general: function () {
      var r = (state.db.settings && state.db.settings.reminders) || {};
      if (!r.enabled) return [];
      var today = L.todayKey(), now = new Date(), cur = now.getHours() * 60 + now.getMinutes();
      var ws = Number(state.db.profile.weekStart) || 6;
      var weekKey = L.weekStartKey(today, ws);
      var fired = r.fired || {};
      var out = [];
      function add(kind, hhmm, key, title, body, route) {
        var m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ''));
        if (!m) return;
        var at = (+m[1]) * 60 + (+m[2]);
        if (cur < at || cur - at > 180) return;
        if (fired[kind] === key) return;
        out.push({ kind: kind, key: key, title: title, body: body, route: route, at: at });
      }
      add('plan', r.plan, today, T('تخطيط اليوم'), T('خمس دقايق ترتّب بيهم يومك قبل ما يبدأ.'), '/day');
      add('review', r.review, today, T('مراجعة اليوم'), T('اقفل يومك بخمس أسئلة قصيرة.'), '/review');
      if (now.getDay() === ws) add('week', r.week, weekKey, T('مراجعة الأسبوع'), T('راجع أسبوعك وحدد هدف الأسبوع الجاي.'), '/week');
      return out;
    },
    fireGeneral: function (g) {
      var title = g.title, body = g.body;
      if (Reminders.canNotify() && navigator.serviceWorker && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready.then(function (reg) {
          try { reg.showNotification(title, { body: body, tag: 'gen-' + g.kind, icon: './icon-512.png', badge: './favicon-32.png', dir: 'rtl', lang: 'ar', data: { route: g.route } }); } catch (e) { }
        }).catch(function () { });
      }
      if (!document.hidden) {
        var root = document.getElementById('toast-root') || document.body;
        var el = document.createElement('div');
        el.className = 'rem-banner';
        el.innerHTML = '<div class="rem-banner-head">' + ico('bell', 16) + '<b>' + esc(title) + '</b></div>' +
          '<div class="tiny dim" style="margin-top:2px">' + esc(body) + '</div>' +
          '<div class="row" style="margin-top:8px;gap:8px">' +
          '<button class="btn sm primary" data-act="go" data-to="' + g.route + '">' + esc(T('افتح')) + '</button>' +
          '<button class="btn sm ghost" data-act="rem-dismiss">' + esc(T('تم')) + '</button></div>';
        el.querySelector('[data-act="rem-dismiss"]').addEventListener('click', function () { el.remove(); });
        el.querySelector('[data-act="go"]').addEventListener('click', function () { el.remove(); });
        root.appendChild(el);
        setTimeout(function () { if (el.parentNode) el.remove(); }, 45000);
      }
    },
    check: function () {
      var r = (state.db.settings && state.db.settings.reminders) || {};
      var g = Reminders.general();
      if (g.length) {
        r.fired = r.fired || {};
        g.forEach(function (item) { Reminders.fireGeneral(item); r.fired[item.kind] = item.key; });
        save();
        if (App.render) App.render();
      }
      var d = Reminders.due();
      if (!d.length) return;
      d.forEach(function (it) {
        Reminders.fire(it);
        it.task.reminder.notifiedAt = isoNow();
      });
      save();
      if (App.render) App.render();
    },
    start: function () {
      setTimeout(Reminders.check, 1200);
      setInterval(Reminders.check, 30000);
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden) Reminders.check();
      });
    }
  };
  App.reminders = Reminders;

  App.actions = App.actions || {};
  App.actions['rem-enabled'] = function () {
    var r = (state.db.settings && state.db.settings.reminders) || {};
    r.enabled = !r.enabled;
    if (r.enabled) Reminders.ask();
    state.db.settings.reminders = r;
    save();
    render();
  };

  App.actions = App.actions || {};
  App.actions['theme-toggle'] = function () {
    App.theme.set(resolvedTheme() === 'dark' ? 'light' : 'dark');
  };
  App.actions['theme-set'] = function (el) {
    App.theme.set((el && el.dataset && el.dataset.val) || 'auto');
  };
  App.actions['go'] = function (el) {
    var to = (el && el.dataset && el.dataset.to) || '/dashboard';
    closeModal();
    App.go(to);
  };
  App.actions['more-menu'] = function () {
    var items = NAV.map(function (n) {
      return '<button class="more-item" data-act="go" data-to="/' + n.id + '">' + ico(n.icon, 18) + '<span>' + T(n.label) + '</span></button>';
    }).join('');
    openModal('<div class="modal-head"><h3>' + T('كل الأقسام') + '</h3>' +
      '<button type="button" class="icon-btn" data-act="close-modal">' + ico('x', 16) + '</button></div>' +
      '<div class="more-grid">' + items + '</div>');
  };
  App.views = App.views || {};
})();
