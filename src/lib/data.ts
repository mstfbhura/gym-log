// Reference data, ported from the original single-file FITCORE app.

export type Muscle = string;

/** [name, kcal, protein g, carbs g, fat g] per serving. */
export type Food = [name: string, kcal: number, protein: number, carbs: number, fat: number];

/** [primary muscles, secondary muscles, compound (1) or isolation (0), form cues]. */
export type ExerciseInfo = [primary: Muscle[], secondary: Muscle[], compound: 0 | 1, cues: string];

/** [exercise name, main lift (1) or accessory (0)]. */
export type PlannedExercise = [name: string, main: 0 | 1];

/** [label, [sets, low reps, high reps] for main lifts, same for accessories]. */
export type Focus = [label: string, main: [number, number, number], accessory: [number, number, number]];

export const MEALS = ["Breakfast","Lunch","Dinner","Snacks","Post-workout"] as const;
/** Display order of meals: breakfast, lunch, post-workout, dinner, snacks. */
export const MORDER = [0,1,4,2,3];

export const FOODS: Food[] = [
  ["Chicken breast, 150 g cooked",248,46,0,5],
  ["Eggs, 2 large",143,13,1,10],
  ["Egg whites, 4",68,14,1,0],
  ["Oats, 50 g dry",190,7,33,4],
  ["White rice, 1 cup cooked",205,4,45,0],
  ["Banana, medium",105,1,27,0],
  ["Greek yogurt 0%, 170 g",100,17,6,1],
  ["Whey isolate, 1 scoop",110,25,1,1],
  ["Peanut butter, 2 tbsp",190,7,7,16],
  ["Salmon, 150 g cooked",310,34,0,18],
  ["Sweet potato, 200 g baked",180,4,41,0],
  ["Whole milk, 250 ml",155,8,12,8],
  ["Almonds, 28 g",164,6,6,14],
  ["Lean beef mince, 150 g cooked",320,37,0,18],
  ["Pasta, 1 cup cooked",220,8,43,1],
  ["Wholemeal bread, 1 slice",80,4,14,1],
  ["Roti, 1 medium",110,3,18,3],
  ["Dal, 1 katori",150,9,20,4],
  ["Paneer, 100 g",265,18,4,20],
  ["Rajma, 1 katori",180,9,28,3],
  ["Chole, 1 katori",210,9,30,6],
  ["Curd, 1 katori",100,6,7,5],
  ["Poha, 1 plate",250,5,45,6],
  ["Idli, 2 with sambar",220,8,40,3],
  ["Masala dosa, 1",370,7,50,15],
  ["Chicken curry, 1 katori",240,25,6,13],
  ["Egg bhurji, 2 eggs",200,13,4,15],
  ["Soya chunks, 50 g dry",170,26,16,0],
  ["Sprouts salad, 1 bowl",120,9,18,1],
  ["Upma, 1 plate",250,6,38,8],
  ["Jeera rice, 1 cup",240,4,44,6],
  ["Tofu, 100 g",145,16,3,9],
  ["Apple, medium",95,1,25,0],
  ["Olive oil, 1 tbsp",119,0,0,14],
  ["Ghee, 1 tsp",45,0,0,5],
];

export const EXDB: Record<string, ExerciseInfo> = {
  "Bench press": [["chest"], ["shoulders","triceps"], 1, "Lie with eyes under the bar, shoulder blades squeezed together and feet planted. Lower the bar to mid-chest with elbows about 45° from your body. Press up and slightly back until arms are straight."],
  "Incline dumbbell press": [["chest"], ["shoulders","triceps"], 1, "Set the bench to 30°. Lower the dumbbells to upper chest with forearms vertical. Press up and slightly in without clanging the weights."],
  "Dips": [["chest","triceps"], ["shoulders"], 1, "Grip the bars and lean forward a little for chest. Lower until upper arms are about parallel to the floor. Push back up without shrugging."],
  "Cable fly": [["chest"], ["shoulders"], 0, "Set pulleys at chest height with a slight bend in the elbows. Bring hands together in a wide arc. Squeeze the chest, then return slowly."],
  "Push-up": [["chest"], ["triceps","shoulders"], 1, "Hands under shoulders, body in a straight line. Lower until your chest nearly touches the floor. Push away hard."],
  "Overhead press": [["shoulders"], ["triceps","traps"], 1, "Bar on front delts, grip just outside shoulders. Brace abs and glutes, press straight up and move your head through. Lock out overhead."],
  "Lateral raise": [["shoulders"], ["traps"], 0, "Lean forward slightly with soft elbows. Raise the dumbbells out to the sides to shoulder height. Lower slowly over 2 to 3 seconds."],
  "Rear delt fly": [["rear delts"], ["upper back"], 0, "Hinge forward with a flat back. Raise the dumbbells out wide, leading with the elbows. Pause, then lower under control."],
  "Face pull": [["rear delts"], ["upper back","traps"], 0, "Set the rope at face height. Pull toward your eyes, splitting the rope and turning thumbs back. Hold one second."],
  "Triceps pushdown": [["triceps"], [], 0, "Pin your elbows at your sides. Push the bar or rope down until arms are straight. Return until forearms are just above parallel."],
  "Skull crusher": [["triceps"], [], 0, "Lie on a bench holding an EZ bar over your chest. Bend only at the elbows to lower it behind your forehead. Extend back up."],
  "Pull-up": [["lats"], ["biceps","upper back"], 1, "Hang with hands just wider than shoulders. Pull your chest to the bar by driving elbows down. Lower all the way with control."],
  "Lat pulldown": [["lats"], ["biceps","upper back"], 1, "Lock your thighs under the pad and lean back slightly. Pull the bar to your upper chest. Let it rise until arms are fully stretched."],
  "Barbell row": [["upper back","lats"], ["rear delts","biceps","lower back"], 1, "Hinge to about 45° with a flat back. Pull the bar to your lower ribs. Lower it without letting your back round."],
  "Seated cable row": [["upper back","lats"], ["biceps","rear delts"], 1, "Sit tall with a slight knee bend. Pull the handle to your stomach and squeeze your shoulder blades. Reach forward under control."],
  "Deadlift": [["hamstrings","glutes","lower back"], ["traps","quads","forearms"], 1, "Bar over mid-foot with shins close. Brace hard, push the floor away and keep the bar against your legs. Stand tall, then hinge back down."],
  "Shrug": [["traps"], ["forearms"], 0, "Hold heavy dumbbells or a bar at your sides. Lift your shoulders straight up toward your ears. Hold one second and lower."],
  "Biceps curl": [["biceps"], ["forearms"], 0, "Keep elbows at your sides, palms up. Curl without swinging your body. Lower all the way down slowly."],
  "Hammer curl": [["biceps","forearms"], [], 0, "Palms face each other. Curl up keeping elbows still. Lower slowly."],
  "Back squat": [["quads","glutes"], ["lower back","hamstrings"], 1, "Bar on upper back, feet shoulder-width. Brace and sit down between your heels until hips pass the knees if mobility allows. Drive up with chest tall."],
  "Front squat": [["quads"], ["glutes","abs"], 1, "Bar on front delts with elbows high. Squat down keeping your torso upright. Drive up through mid-foot."],
  "Leg press": [["quads"], ["glutes"], 1, "Feet shoulder-width in the middle of the plate. Lower until knees reach about 90° without your lower back lifting. Press without slamming the knees straight."],
  "Bulgarian split squat": [["quads","glutes"], ["hamstrings"], 1, "Back foot on a bench, front foot well forward. Drop straight down until the back knee nearly touches. Drive up through the front heel."],
  "Romanian deadlift": [["hamstrings","glutes"], ["lower back"], 1, "Soft knees, push hips back while the bar slides down your thighs. Stop at a strong hamstring stretch. Squeeze glutes to stand."],
  "Hip thrust": [["glutes"], ["hamstrings"], 1, "Upper back on a bench, bar over hips. Drive hips up until your body is flat from knees to shoulders. Pause and squeeze."],
  "Leg curl": [["hamstrings"], ["calves"], 0, "Set the pad just above your heels. Curl as far as you can. Lower slowly."],
  "Leg extension": [["quads"], [], 0, "Line your knees up with the machine pivot. Extend fully and pause. Lower under control."],
  "Calf raise": [["calves"], [], 0, "Balls of your feet on a step. Drop the heels for a deep stretch and pause. Rise as high as possible."],
  "Plank": [["abs"], ["obliques"], 0, "Forearms under shoulders, body straight. Squeeze glutes and brace your stomach. Breathe slowly."],
  "Hanging leg raise": [["abs"], ["obliques"], 0, "Hang from a bar. Curl your pelvis up and raise your legs without swinging. Lower slowly."],
  "Cable crunch": [["abs"], [], 0, "Kneel holding a rope behind your head. Crunch your ribs toward your hips. Return slowly."],
  "Wrist curl": [["forearms"], [], 0, "Rest forearms on your thighs, palms up. Curl the weight up with your wrists only. Lower fully."],
};

export const MUS: Muscle[] = ["chest","shoulders","rear delts","biceps","triceps","forearms","abs","obliques","traps","lats","upper back","lower back","glutes","quads","hamstrings","calves"];

/** Large muscles that need 72 h to recover instead of 48 h. */
export const BIG: Muscle[] = ["chest","lats","upper back","lower back","glutes","quads","hamstrings"];

/** Quick templates for an extra session outside the plan. */
export const TPL: Record<string, string[]> = {
  "Push": ["Bench press","Incline dumbbell press","Overhead press","Lateral raise","Triceps pushdown"],
  "Pull": ["Pull-up","Barbell row","Lat pulldown","Face pull","Biceps curl"],
  "Legs": ["Back squat","Romanian deadlift","Leg press","Leg curl","Calf raise"],
  "Full body": ["Back squat","Bench press","Barbell row","Overhead press","Romanian deadlift"],
  "Upper": ["Bench press","Barbell row","Overhead press","Lat pulldown","Biceps curl","Triceps pushdown"],
  "Lower": ["Deadlift","Front squat","Hip thrust","Leg extension","Calf raise"],
};

/** Named training days. */
export const LIB: Record<string, PlannedExercise[]> = {
  "Full body A": [["Back squat",1],["Bench press",1],["Barbell row",1],["Lateral raise",0],["Plank",0]],
  "Full body B": [["Deadlift",1],["Overhead press",1],["Lat pulldown",1],["Leg curl",0],["Biceps curl",0]],
  "Full body C": [["Front squat",1],["Incline dumbbell press",1],["Seated cable row",1],["Hip thrust",0],["Triceps pushdown",0]],
  "Upper A": [["Bench press",1],["Barbell row",1],["Overhead press",1],["Lat pulldown",0],["Biceps curl",0],["Triceps pushdown",0]],
  "Upper B": [["Incline dumbbell press",1],["Pull-up",1],["Dips",0],["Seated cable row",0],["Lateral raise",0],["Hammer curl",0]],
  "Lower A": [["Back squat",1],["Romanian deadlift",1],["Leg press",0],["Leg curl",0],["Calf raise",0]],
  "Lower B": [["Deadlift",1],["Bulgarian split squat",0],["Hip thrust",0],["Leg extension",0],["Calf raise",0]],
  "Push": [["Bench press",1],["Overhead press",1],["Incline dumbbell press",0],["Lateral raise",0],["Triceps pushdown",0],["Skull crusher",0]],
  "Pull": [["Barbell row",1],["Pull-up",1],["Lat pulldown",0],["Face pull",0],["Biceps curl",0],["Hammer curl",0]],
  "Legs": [["Back squat",1],["Romanian deadlift",1],["Leg press",0],["Leg curl",0],["Calf raise",0],["Hanging leg raise",0]],
  "Chest": [["Bench press",1],["Incline dumbbell press",1],["Dips",0],["Cable fly",0]],
  "Back": [["Deadlift",1],["Pull-up",1],["Barbell row",0],["Lat pulldown",0],["Face pull",0]],
  "Shoulders": [["Overhead press",1],["Lateral raise",0],["Rear delt fly",0],["Face pull",0],["Shrug",0]],
  "Arms": [["Biceps curl",0],["Skull crusher",0],["Hammer curl",0],["Triceps pushdown",0],["Cable crunch",0]],
};

export const SPL: Record<string, string[]> = {
  "Push / pull / legs": ["Push","Pull","Legs"],
  "Body part split": ["Chest","Back","Legs","Shoulders","Arms"],
  "Upper / lower": ["Upper A","Lower A","Upper B","Lower B"],
  "Full body": ["Full body A","Full body B","Full body C"],
  "Push / pull / legs + upper / lower": ["Push","Pull","Legs","Upper A","Lower A"],
  "Custom": [],
};

export const SPLN: Record<string, string> = {
  "Push / pull / legs": "Push, pull, legs (PPL)",
  "Body part split": "Bro split (one muscle a day)",
  "Upper / lower": "Upper / lower",
  "Full body": "Full body",
  "Push / pull / legs + upper / lower": "PPL + upper / lower",
  "Custom": "Custom split",
};

export const FOC: Record<string, Focus> = {
  muscle: ["Build muscle",[4,6,10],[3,10,15]],
  strength: ["Strength",[5,3,5],[3,8,10]],
  fat: ["Fat loss",[3,8,12],[3,12,15]],
  general: ["General fitness",[3,8,12],[3,10,15]],
};

/** Week order Monday first, as JS weekday numbers. */
export const WD = [1,2,3,4,5,6,0];
export const WDN = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

export const autoSplit = (n: number) =>
  n <= 3 ? "Full body" : n === 4 ? "Upper / lower" : n === 5 ? "Push / pull / legs + upper / lower" : "Push / pull / legs";
