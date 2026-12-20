import type { Equipment, Exercise, LogType, Muscle, RankLift } from '../db/types';

// [name, primary, secondary, equipment, cues ("|" separated), logType?, rankLift?]
type Row = [string, Muscle, Muscle[], Equipment, string, LogType?, RankLift?];

const rows: Row[] = [
  // ---------- Chest ----------
  ['Bench Press (Barbell)', 'chest', ['triceps', 'shoulders'], 'barbell', 'Shoulder blades pinned back and down|Lower the bar to mid-chest with elbows ~45°|Drive feet into the floor and press up and slightly back', 'weightReps', 'bench'],
  ['Incline Bench Press (Barbell)', 'chest', ['shoulders', 'triceps'], 'barbell', 'Bench at 30–45°|Lower to upper chest under control|Press up in a straight line over the shoulders'],
  ['Decline Bench Press (Barbell)', 'chest', ['triceps'], 'barbell', 'Hook legs securely|Lower bar to lower chest|Press up keeping wrists stacked over elbows'],
  ['Close-Grip Bench Press', 'triceps', ['chest', 'shoulders'], 'barbell', 'Hands about shoulder-width|Keep elbows tucked close to the body|Touch lower chest and press to lockout'],
  ['Bench Press (Dumbbell)', 'chest', ['triceps', 'shoulders'], 'dumbbell', 'Start dumbbells over the chest|Lower until a deep stretch at the chest|Press up and slightly together'],
  ['Incline Bench Press (Dumbbell)', 'chest', ['shoulders', 'triceps'], 'dumbbell', 'Bench at 30–45°|Lower to the sides of the upper chest|Press without clanging the dumbbells'],
  ['Decline Bench Press (Dumbbell)', 'chest', ['triceps'], 'dumbbell', 'Secure legs on the decline bench|Lower to the lower chest|Press up smoothly'],
  ['Chest Fly (Dumbbell)', 'chest', ['shoulders'], 'dumbbell', 'Slight bend in the elbows throughout|Open the arms wide until a chest stretch|Hug the weights back together'],
  ['Incline Chest Fly (Dumbbell)', 'chest', ['shoulders'], 'dumbbell', 'Bench at 30°|Keep a soft elbow bend|Squeeze the upper chest at the top'],
  ['Cable Crossover', 'chest', ['shoulders'], 'cable', 'Pulleys set high, step forward|Sweep hands down and together|Control the return to a full stretch'],
  ['Low-to-High Cable Fly', 'chest', ['shoulders'], 'cable', 'Pulleys set low|Sweep hands up to chin height|Focus on the upper chest'],
  ['Chest Press (Machine)', 'chest', ['triceps', 'shoulders'], 'machine', 'Handles level with mid-chest|Press without locking elbows hard|Return slowly to a stretch'],
  ['Pec Deck', 'chest', ['shoulders'], 'machine', 'Elbows slightly bent, at chest height|Bring pads together and squeeze|Open slowly'],
  ['Push-Up', 'chest', ['triceps', 'shoulders', 'abs'], 'bodyweight', 'Body in a straight line|Lower chest to just above the floor|Push the floor away', 'reps'],
  ['Incline Push-Up', 'chest', ['triceps', 'shoulders'], 'bodyweight', 'Hands on a bench or box|Body straight from head to heels|Lower chest to the edge and press', 'reps'],
  ['Diamond Push-Up', 'triceps', ['chest'], 'bodyweight', 'Hands together under the chest|Elbows track back|Press to full lockout', 'reps'],
  ['Chest Dip', 'chest', ['triceps', 'shoulders'], 'bodyweight', 'Lean the torso forward|Lower until shoulders are below elbows|Press up without shrugging', 'reps'],
  ['Smith Machine Bench Press', 'chest', ['triceps', 'shoulders'], 'smith', 'Bar path over mid-chest|Shoulder blades retracted|Press to lockout under control'],
  ['Floor Press (Dumbbell)', 'chest', ['triceps'], 'dumbbell', 'Lie on the floor, knees bent|Lower until upper arms touch the floor|Pause, then press'],

  // ---------- Back ----------
  ['Deadlift (Barbell)', 'hamstrings', ['glutes', 'lowerBack', 'back', 'traps', 'forearms'], 'barbell', 'Bar over mid-foot, shins close|Brace and pull the slack out of the bar|Push the floor away and lock hips and knees together', 'weightReps', 'deadlift'],
  ['Sumo Deadlift', 'glutes', ['quads', 'hamstrings', 'adductors', 'lowerBack'], 'barbell', 'Wide stance, toes out|Grip inside the knees, chest up|Spread the floor and stand tall'],
  ['Trap Bar Deadlift', 'quads', ['glutes', 'hamstrings', 'back', 'traps'], 'other', 'Stand centred in the bar|Hips lower than a conventional pull|Drive up through the whole foot'],
  ['Romanian Deadlift (Barbell)', 'hamstrings', ['glutes', 'lowerBack'], 'barbell', 'Soft knees, push hips back|Bar slides down the thighs|Stop at a hamstring stretch, then drive hips forward'],
  ['Romanian Deadlift (Dumbbell)', 'hamstrings', ['glutes', 'lowerBack'], 'dumbbell', 'Hinge at the hips with a flat back|Dumbbells close to the legs|Squeeze glutes to stand'],
  ['Bent-Over Row (Barbell)', 'back', ['lats', 'biceps', 'lowerBack'], 'barbell', 'Hinge to about 45° with a flat back|Pull the bar to the lower ribs|Lower under control without standing up', 'weightReps', 'row'],
  ['Pendlay Row', 'back', ['lats', 'biceps'], 'barbell', 'Torso parallel to the floor|Bar starts dead on the floor each rep|Explode to the lower chest'],
  ['Dumbbell Row', 'lats', ['back', 'biceps'], 'dumbbell', 'Hand and knee on a bench|Pull the elbow towards the hip|Lower to a full stretch'],
  ['Chest-Supported Row (Dumbbell)', 'back', ['lats', 'biceps'], 'dumbbell', 'Chest on an incline bench|Row elbows back and squeeze|No momentum from the hips'],
  ['T-Bar Row', 'back', ['lats', 'biceps', 'lowerBack'], 'barbell', 'Straddle the bar, hinge forward|Pull handle to the chest|Squeeze the shoulder blades'],
  ['Seated Cable Row', 'back', ['lats', 'biceps'], 'cable', 'Sit tall, slight knee bend|Pull handle to the stomach|Let the shoulders reach forward on the return'],
  ['Seated Row (Machine)', 'back', ['lats', 'biceps'], 'machine', 'Chest against the pad|Drive elbows back|Pause and squeeze'],
  ['Lat Pulldown (Cable)', 'lats', ['biceps', 'back'], 'cable', 'Grip just wider than shoulders|Pull the bar to the upper chest|Control the bar back up to a full stretch'],
  ['Close-Grip Lat Pulldown', 'lats', ['biceps', 'back'], 'cable', 'Neutral close handle|Lean back slightly|Pull elbows down to the ribs'],
  ['Straight-Arm Pulldown', 'lats', ['triceps'], 'cable', 'Arms straight, slight hinge|Sweep the bar down to the thighs|Feel the lats, not the triceps'],
  ['Pull-Up', 'lats', ['biceps', 'back', 'forearms'], 'bodyweight', 'Overhand grip, start from a dead hang|Pull the chest towards the bar|Lower all the way down', 'reps'],
  ['Chin-Up', 'lats', ['biceps', 'back'], 'bodyweight', 'Underhand grip, shoulder-width|Pull chin over the bar|Full extension at the bottom', 'reps'],
  ['Weighted Pull-Up', 'lats', ['biceps', 'back'], 'other', 'Belt or dumbbell between the feet|Dead hang start|Pull chin over the bar'],
  ['Assisted Pull-Up (Machine)', 'lats', ['biceps', 'back'], 'machine', 'Kneel on the pad|Pull chest to the bar|Less assistance = harder', 'assisted'],
  ['Inverted Row', 'back', ['lats', 'biceps'], 'bodyweight', 'Body straight under a bar|Pull chest to the bar|Lower under control', 'reps'],
  ['Face Pull', 'shoulders', ['traps', 'back'], 'cable', 'Rope at face height|Pull towards the forehead, elbows high|Rotate hands back at the end'],
  ['Shrug (Barbell)', 'traps', ['forearms'], 'barbell', 'Stand tall holding the bar|Shrug straight up to the ears|Pause and lower slowly'],
  ['Shrug (Dumbbell)', 'traps', ['forearms'], 'dumbbell', 'Arms by the sides|Shrug straight up|No rolling of the shoulders'],
  ['Rack Pull', 'back', ['traps', 'glutes', 'hamstrings', 'lowerBack'], 'barbell', 'Bar set just below the knees|Brace hard|Lock out hips and shoulders'],
  ['Back Extension', 'lowerBack', ['glutes', 'hamstrings'], 'bodyweight', 'Hips on the pad edge|Lower with a flat back|Rise until body is straight', 'reps'],
  ['Good Morning', 'hamstrings', ['lowerBack', 'glutes'], 'barbell', 'Bar on the upper back|Push hips back with soft knees|Stand by driving hips forward'],
  ['Kettlebell Swing', 'glutes', ['hamstrings', 'lowerBack', 'shoulders'], 'kettlebell', 'Hike the bell back between the legs|Snap the hips forward|Let the bell float to chest height'],

  // ---------- Shoulders ----------
  ['Overhead Press (Barbell)', 'shoulders', ['triceps', 'traps', 'abs'], 'barbell', 'Bar on the front of the shoulders|Squeeze glutes, brace the core|Press up and move the head through', 'weightReps', 'ohp'],
  ['Seated Overhead Press (Barbell)', 'shoulders', ['triceps'], 'barbell', 'Back against an upright bench|Lower to chin level|Press to lockout'],
  ['Push Press', 'shoulders', ['triceps', 'quads', 'glutes'], 'barbell', 'Small dip at the knees|Drive with the legs|Press the bar to lockout'],
  ['Shoulder Press (Dumbbell)', 'shoulders', ['triceps'], 'dumbbell', 'Dumbbells at ear height|Press up and slightly in|Lower to a full range'],
  ['Arnold Press', 'shoulders', ['triceps'], 'dumbbell', 'Start palms facing you|Rotate palms out as you press|Reverse on the way down'],
  ['Shoulder Press (Machine)', 'shoulders', ['triceps'], 'machine', 'Handles at shoulder height|Press without shrugging|Lower slowly'],
  ['Lateral Raise (Dumbbell)', 'shoulders', ['traps'], 'dumbbell', 'Slight lean forward|Raise out to the sides to shoulder height|Lead with the elbows'],
  ['Lateral Raise (Cable)', 'shoulders', [], 'cable', 'Pulley low, cross-body|Raise out to the side|Control the lowering'],
  ['Lateral Raise (Machine)', 'shoulders', [], 'machine', 'Pads on the outside of the arms|Raise to shoulder height|Pause at the top'],
  ['Front Raise (Dumbbell)', 'shoulders', ['chest'], 'dumbbell', 'Arms straight in front|Raise to eye level|No swinging'],
  ['Rear Delt Fly (Dumbbell)', 'shoulders', ['back', 'traps'], 'dumbbell', 'Hinge forward with a flat back|Raise arms out wide|Squeeze the rear delts'],
  ['Reverse Pec Deck', 'shoulders', ['back'], 'machine', 'Chest against the pad|Sweep arms back|Pause and return slowly'],
  ['Upright Row (Barbell)', 'shoulders', ['traps', 'biceps'], 'barbell', 'Hands shoulder-width|Pull bar up along the body|Stop at lower-chest height'],
  ['Landmine Press', 'shoulders', ['chest', 'triceps'], 'barbell', 'Bar end anchored|Press up and forward|Brace the core'],
  ['Handstand Push-Up', 'shoulders', ['triceps'], 'bodyweight', 'Kick up against a wall|Lower head to the floor|Press to lockout', 'reps'],

  // ---------- Biceps ----------
  ['Bicep Curl (Barbell)', 'biceps', ['forearms'], 'barbell', 'Elbows pinned at the sides|Curl the bar to the shoulders|Lower all the way'],
  ['Bicep Curl (EZ Bar)', 'biceps', ['forearms'], 'ezbar', 'Grip the angled handles|Curl without swinging|Control the eccentric'],
  ['Bicep Curl (Dumbbell)', 'biceps', ['forearms'], 'dumbbell', 'Palms forward|Curl and squeeze at the top|Lower slowly'],
  ['Hammer Curl', 'biceps', ['forearms'], 'dumbbell', 'Neutral grip, thumbs up|Curl to the shoulder|Keep elbows still'],
  ['Incline Curl (Dumbbell)', 'biceps', [], 'dumbbell', 'Lie back on a 45–60° incline|Let arms hang straight|Curl without moving the elbows'],
  ['Preacher Curl', 'biceps', [], 'ezbar', 'Armpits snug on the pad|Lower to almost straight|Curl up and squeeze'],
  ['Preacher Curl (Machine)', 'biceps', [], 'machine', 'Upper arms flat on the pad|Curl through full range|Slow negative'],
  ['Concentration Curl', 'biceps', [], 'dumbbell', 'Elbow braced on the inner thigh|Curl towards the shoulder|Squeeze at the top'],
  ['Cable Curl', 'biceps', ['forearms'], 'cable', 'Straight bar on a low pulley|Elbows at the sides|Curl and control down'],
  ['Spider Curl', 'biceps', [], 'dumbbell', 'Chest on an incline bench, arms hanging|Curl straight up|Pause at the top'],
  ['Reverse Curl', 'forearms', ['biceps'], 'ezbar', 'Overhand grip|Curl without swinging|Lower slowly'],

  // ---------- Triceps ----------
  ['Triceps Pushdown (Cable)', 'triceps', [], 'cable', 'Elbows pinned to the sides|Push down to full lockout|Let the forearms rise to 90°'],
  ['Rope Pushdown', 'triceps', [], 'cable', 'Rope on a high pulley|Spread the rope at the bottom|Keep elbows still'],
  ['Overhead Triceps Extension (Cable)', 'triceps', [], 'cable', 'Face away from the pulley|Elbows by the ears|Extend overhead fully'],
  ['Overhead Triceps Extension (Dumbbell)', 'triceps', [], 'dumbbell', 'Hold one dumbbell with both hands|Lower behind the head|Extend to lockout'],
  ['Skull Crusher', 'triceps', [], 'ezbar', 'Lie on a bench, arms vertical|Lower the bar towards the forehead|Extend without flaring elbows'],
  ['Triceps Dip', 'triceps', ['chest', 'shoulders'], 'bodyweight', 'Torso upright|Lower to 90° at the elbows|Press to lockout', 'reps'],
  ['Bench Dip', 'triceps', ['shoulders'], 'bodyweight', 'Hands on a bench behind you|Lower hips down|Press back up', 'reps'],
  ['Triceps Kickback', 'triceps', [], 'dumbbell', 'Hinge forward, upper arm parallel to the floor|Extend the arm back|Squeeze at lockout'],
  ['Triceps Dip (Machine)', 'triceps', ['chest'], 'machine', 'Sit tall|Press handles down|Control the return'],
  ['JM Press', 'triceps', ['chest'], 'barbell', 'Close grip on a flat bench|Lower bar towards the chin|Press back to lockout'],

  // ---------- Forearms ----------
  ['Wrist Curl (Barbell)', 'forearms', [], 'barbell', 'Forearms on the thighs, palms up|Curl the wrists up|Lower to a stretch'],
  ['Reverse Wrist Curl', 'forearms', [], 'dumbbell', 'Palms down on the thighs|Lift the back of the hand|Slow negative'],
  ["Farmer's Carry", 'forearms', ['traps', 'abs'], 'dumbbell', 'Heavy weights at the sides|Walk tall with short steps|Grip hard throughout', 'duration'],
  ['Dead Hang', 'forearms', ['lats'], 'bodyweight', 'Grip the bar overhead|Hang with relaxed shoulders|Hold for time', 'duration'],

  // ---------- Legs: quads ----------
  ['Squat (Barbell)', 'quads', ['glutes', 'hamstrings', 'lowerBack', 'adductors'], 'barbell', 'Bar on the upper back, brace hard|Sit down between the hips to below parallel|Drive up keeping the chest proud', 'weightReps', 'squat'],
  ['Front Squat (Barbell)', 'quads', ['glutes', 'abs'], 'barbell', 'Bar on the front of the shoulders, elbows high|Sit straight down|Stay upright through the drive'],
  ['Pause Squat', 'quads', ['glutes', 'hamstrings'], 'barbell', 'Squat to depth|Hold 2 seconds without relaxing|Drive up explosively'],
  ['Box Squat', 'quads', ['glutes', 'hamstrings'], 'barbell', 'Sit back to a box at parallel|Stay tight on the box|Drive up'],
  ['Goblet Squat', 'quads', ['glutes', 'abs'], 'dumbbell', 'Hold a dumbbell at the chest|Squat deep with elbows inside knees|Stand tall'],
  ['Hack Squat (Machine)', 'quads', ['glutes'], 'machine', 'Back flat on the pad|Lower deep with knees forward|Press through the whole foot'],
  ['Leg Press', 'quads', ['glutes', 'hamstrings'], 'machine', 'Feet shoulder-width on the platform|Lower until knees near the chest|Press without locking knees hard'],
  ['Smith Machine Squat', 'quads', ['glutes'], 'smith', 'Feet slightly forward|Squat to depth|Press up'],
  ['Bulgarian Split Squat', 'quads', ['glutes', 'adductors'], 'dumbbell', 'Rear foot on a bench|Lower straight down|Drive through the front heel'],
  ['Walking Lunge', 'quads', ['glutes', 'hamstrings'], 'dumbbell', 'Long step forward|Back knee to just above the floor|Step through into the next lunge'],
  ['Reverse Lunge', 'quads', ['glutes'], 'dumbbell', 'Step back|Lower the back knee|Drive back to standing'],
  ['Step-Up', 'quads', ['glutes'], 'dumbbell', 'Whole foot on the box|Drive up through the heel|Lower slowly'],
  ['Leg Extension', 'quads', [], 'machine', 'Knee aligned with the pivot|Extend to straight legs|Lower slowly'],
  ['Sissy Squat', 'quads', [], 'bodyweight', 'Rise onto the toes|Lean back as the knees travel forward|Return upright', 'reps'],
  ['Pistol Squat', 'quads', ['glutes'], 'bodyweight', 'One leg out in front|Squat on one leg to full depth|Stand without the free foot touching', 'reps'],
  ['Wall Sit', 'quads', [], 'bodyweight', 'Back flat on the wall|Thighs parallel to the floor|Hold', 'duration'],
  ['Belt Squat', 'quads', ['glutes'], 'machine', 'Belt around the hips|Squat deep with an upright torso|Drive up'],

  // ---------- Legs: hamstrings / glutes ----------
  ['Lying Leg Curl', 'hamstrings', ['calves'], 'machine', 'Pad just above the heels|Curl heels to the glutes|Lower slowly'],
  ['Seated Leg Curl', 'hamstrings', [], 'machine', 'Thigh pad snug|Curl down and back|Control the return'],
  ['Nordic Hamstring Curl', 'hamstrings', [], 'bodyweight', 'Ankles anchored|Lower the body slowly forward|Catch and push back up', 'reps'],
  ['Stiff-Leg Deadlift', 'hamstrings', ['lowerBack', 'glutes'], 'barbell', 'Legs nearly straight|Hinge to a deep stretch|Return by driving hips forward'],
  ['Single-Leg Romanian Deadlift', 'hamstrings', ['glutes'], 'dumbbell', 'Balance on one leg|Hinge while the back leg rises|Keep hips square'],
  ['Hip Thrust (Barbell)', 'glutes', ['hamstrings'], 'barbell', 'Upper back on a bench, bar on the hips|Drive hips up to a straight line|Pause and squeeze'],
  ['Hip Thrust (Machine)', 'glutes', ['hamstrings'], 'machine', 'Pad over the hips|Drive up to lockout|Lower slowly'],
  ['Glute Bridge', 'glutes', ['hamstrings'], 'bodyweight', 'Lie on your back, knees bent|Drive hips up|Squeeze the glutes at the top', 'reps'],
  ['Cable Kickback', 'glutes', ['hamstrings'], 'cable', 'Ankle strap on a low pulley|Kick the leg back|Avoid arching the lower back'],
  ['Hip Abduction (Machine)', 'abductors', ['glutes'], 'machine', 'Pads outside the knees|Push legs apart|Return slowly'],
  ['Hip Adduction (Machine)', 'adductors', [], 'machine', 'Pads inside the knees|Squeeze legs together|Control the opening'],
  ['Lateral Band Walk', 'abductors', ['glutes'], 'band', 'Band around the knees|Half squat stance|Step sideways keeping tension', 'reps'],
  ['Cossack Squat', 'adductors', ['quads', 'glutes'], 'bodyweight', 'Wide stance|Shift into one leg, other leg straight|Alternate sides', 'reps'],
  ['Glute Ham Raise', 'hamstrings', ['glutes'], 'other', 'Knees behind the pad|Lower with a straight body|Curl back up', 'reps'],

  // ---------- Calves ----------
  ['Standing Calf Raise (Machine)', 'calves', [], 'machine', 'Balls of the feet on the edge|Lower to a full stretch|Rise as high as possible'],
  ['Seated Calf Raise', 'calves', [], 'machine', 'Pad over the knees|Full stretch at the bottom|Pause at the top'],
  ['Calf Raise (Dumbbell)', 'calves', [], 'dumbbell', 'Stand on a step holding a dumbbell|Lower heel below the step|Rise onto the toes'],
  ['Leg Press Calf Raise', 'calves', [], 'machine', 'Balls of the feet on the sled edge|Press through the toes|Full range'],
  ['Donkey Calf Raise', 'calves', [], 'machine', 'Hinged forward|Lower to a deep stretch|Rise up fully'],

  // ---------- Core ----------
  ['Plank', 'abs', ['obliques', 'shoulders'], 'bodyweight', 'Forearms under shoulders|Body in a straight line|Squeeze glutes and brace', 'duration'],
  ['Side Plank', 'obliques', ['abs'], 'bodyweight', 'Elbow under the shoulder|Hips high in a straight line|Hold each side', 'duration'],
  ['Crunch', 'abs', [], 'bodyweight', 'Knees bent, hands by the head|Curl the ribs towards the hips|Lower slowly', 'reps'],
  ['Cable Crunch', 'abs', [], 'cable', 'Kneel holding a rope by the head|Crunch the ribs to the hips|Keep hips still'],
  ['Hanging Leg Raise', 'abs', ['obliques'], 'bodyweight', 'Dead hang|Raise legs to hip height or higher|No swinging', 'reps'],
  ['Hanging Knee Raise', 'abs', [], 'bodyweight', 'Dead hang|Pull knees to the chest|Lower slowly', 'reps'],
  ['Lying Leg Raise', 'abs', [], 'bodyweight', 'Lower back pressed down|Raise straight legs to vertical|Lower without touching the floor', 'reps'],
  ['Ab Wheel Rollout', 'abs', ['lats', 'shoulders'], 'other', 'Kneel holding the wheel|Roll out with a braced core|Pull back with the abs', 'reps'],
  ['Russian Twist', 'obliques', ['abs'], 'bodyweight', 'Sit leaning back, feet up|Rotate side to side|Move with control', 'reps'],
  ['Pallof Press', 'obliques', ['abs'], 'cable', 'Stand side-on to the pulley|Press the handle straight out|Resist the rotation'],
  ['Dead Bug', 'abs', [], 'bodyweight', 'Lower back flat on the floor|Extend opposite arm and leg|Return and switch', 'reps'],
  ['Woodchopper (Cable)', 'obliques', ['abs', 'shoulders'], 'cable', 'Pulley set high|Rotate and pull diagonally down|Pivot the back foot'],
  ['Decline Sit-Up', 'abs', [], 'bodyweight', 'Feet hooked on a decline bench|Sit all the way up|Lower slowly', 'reps'],
  ['Hollow Body Hold', 'abs', [], 'bodyweight', 'Lower back pressed down|Arms and legs extended off the floor|Hold', 'duration'],
  ['Mountain Climber', 'abs', ['shoulders', 'quads'], 'bodyweight', 'High plank|Drive knees to the chest alternately|Keep hips low', 'reps'],
  ['V-Up', 'abs', [], 'bodyweight', 'Lie flat|Raise legs and torso together|Touch toes at the top', 'reps'],
  ['Neck Curl', 'neck', [], 'other', 'Lie on a bench, head off the edge|Curl the chin to the chest|Light weight, slow reps'],

  // ---------- Kettlebell / full body ----------
  ['Kettlebell Goblet Squat', 'quads', ['glutes'], 'kettlebell', 'Hold the bell by the horns|Squat deep|Stand tall'],
  ['Turkish Get-Up', 'shoulders', ['abs', 'glutes'], 'kettlebell', 'Bell locked out overhead|Move through each step slowly|Keep eyes on the bell'],
  ['Kettlebell Clean and Press', 'shoulders', ['glutes', 'hamstrings'], 'kettlebell', 'Clean the bell to the rack|Press overhead|Return under control'],
  ['Kettlebell Snatch', 'shoulders', ['glutes', 'hamstrings', 'back'], 'kettlebell', 'Hike back like a swing|Pull high and punch through|Lock out overhead'],
  ['Power Clean', 'quads', ['glutes', 'hamstrings', 'traps', 'back'], 'barbell', 'Start like a deadlift|Explode with the hips|Catch in the front rack'],
  ['Hang Clean', 'quads', ['traps', 'glutes', 'hamstrings'], 'barbell', 'Bar at the hips|Dip and drive|Catch high in the front rack'],
  ['Thruster', 'quads', ['shoulders', 'glutes', 'triceps'], 'barbell', 'Front squat to depth|Drive up and press in one move|Lock out overhead'],
  ['Burpee', 'quads', ['chest', 'abs'], 'bodyweight', 'Drop to a push-up|Jump the feet back in|Jump up with a clap', 'reps'],
  ['Box Jump', 'quads', ['glutes', 'calves'], 'bodyweight', 'Swing the arms|Jump and land softly on the box|Step down', 'reps'],
  ['Sled Push', 'quads', ['glutes', 'calves'], 'other', 'Low body angle|Drive with short powerful steps|Keep arms locked', 'duration'],

  // ---------- Bands / misc ----------
  ['Band Pull-Apart', 'shoulders', ['back', 'traps'], 'band', 'Arms straight in front|Pull the band apart to the chest|Squeeze the shoulder blades', 'reps'],
  ['Band Face Pull', 'shoulders', ['traps'], 'band', 'Band anchored at face height|Pull to the forehead|Elbows high', 'reps'],
  ['Banded Squat', 'quads', ['glutes'], 'band', 'Stand on the band, loops on the shoulders|Squat down|Drive up against the band', 'reps'],
  ['Banded Bicep Curl', 'biceps', [], 'band', 'Stand on the band|Curl up|Lower slowly', 'reps'],
  ['Banded Triceps Extension', 'triceps', [], 'band', 'Band anchored high|Extend the arms down|Control the return', 'reps'],

  // ---------- Cardio ----------
  ['Running', 'quads', ['calves', 'hamstrings'], 'other', 'Easy relaxed stride|Land under the hips|Breathe steadily', 'duration'],
  ['Rowing Machine', 'back', ['quads', 'biceps', 'hamstrings'], 'machine', 'Legs, then body, then arms|Reverse on the return|Smooth even strokes', 'duration'],
  ['Cycling', 'quads', ['calves', 'hamstrings'], 'machine', 'Seat at hip height|Steady cadence|Keep the upper body relaxed', 'duration'],
  ['Jump Rope', 'calves', ['shoulders'], 'other', 'Stay on the balls of the feet|Turn the rope with the wrists|Small hops', 'duration'],
  ['Stair Climber', 'quads', ['glutes', 'calves'], 'machine', 'Stand tall|Light grip on the rails|Steady pace', 'duration'],
  ['Elliptical', 'quads', ['glutes'], 'machine', 'Upright posture|Push and pull the handles|Steady rhythm', 'duration'],
  ['Battle Ropes', 'shoulders', ['abs', 'forearms'], 'other', 'Half squat stance|Alternate fast waves|Keep the core braced', 'duration'],
];

export function slug(name: string): string {
  return name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export const BUILT_IN_EXERCISES: Exercise[] = rows.map(
  ([name, primaryMuscle, secondaryMuscles, equipment, cues, logType = 'weightReps', rankLift]) => ({
    id: slug(name),
    name,
    primaryMuscle,
    secondaryMuscles,
    equipment,
    logType,
    instructions: cues.split('|'),
    isCustom: false,
    ...(rankLift ? { rankLift } : {}),
  }),
);

export const MUSCLE_LABELS: Record<string, string> = {
  chest: 'Chest', back: 'Upper back', lats: 'Lats', traps: 'Traps', shoulders: 'Shoulders',
  biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms', abs: 'Abs', obliques: 'Obliques',
  lowerBack: 'Lower back', glutes: 'Glutes', quads: 'Quads', hamstrings: 'Hamstrings',
  calves: 'Calves', adductors: 'Adductors', abductors: 'Abductors', neck: 'Neck',
};

export const EQUIPMENT_LABELS: Record<string, string> = {
  barbell: 'Barbell', dumbbell: 'Dumbbell', machine: 'Machine', cable: 'Cable',
  bodyweight: 'Bodyweight', kettlebell: 'Kettlebell', band: 'Band', smith: 'Smith machine',
  ezbar: 'EZ bar', other: 'Other',
};
