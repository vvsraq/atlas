import { exerciseFamily } from './types.ts'

export const pushExercises = [
  ...exerciseFamily('Push', {
    primary: ['Chest'], secondary: ['Triceps', 'Front deltoids'],
    actions: ['shoulderHorizontalAdduction', 'elbowExtension'],
  }, [
    ['Bench press', ['Barbell', 'Bench'], 'Plant your feet and lower the bar toward your mid-chest. Press back up with wrists above elbows.', 'Bouncing the bar or lifting the hips.', ['Barbell bench press', 'Flat bench press']],
    ['Dumbbell bench press', ['Dumbbell', 'Bench'], 'Hold a dumbbell over each shoulder. Lower them evenly, then press them back over your shoulders.', 'Letting the dumbbells drift over your face or collide.'],
    ['Incline barbell bench press', ['Barbell', 'Bench'], 'Set a low incline. Lower the bar toward the upper chest, then press along the same path.', 'Using a steep bench or flaring the elbows straight out.', ['Incline bench press']],
    ['Incline dumbbell press', ['Dumbbell', 'Bench'], 'With a low incline, lower the dumbbells beside your upper chest. Press up evenly.', 'Shrugging as you press or letting one arm drift.'],
    ['Decline dumbbell press', ['Dumbbell', 'Bench'], 'Secure your legs on the decline bench. Lower the dumbbells beside the chest and press up together.', 'Using an unsecured setup or cutting the lowering phase short.'],
    ['Dumbbell floor press', 'Dumbbell', 'Lie on the floor. Lower until the upper arms touch lightly, then press up.', 'Slamming your elbows into the floor or arching to gain range.'],
    ['Machine chest press', 'Machine', 'Set the handles around chest height. Press forward with your back supported, then return slowly.', 'Leaving the back pad or letting the stack slam.'],
    ['Single-arm cable chest press', 'Cable', 'Face away from a chest-height pulley in a staggered stance. Press one handle forward without turning your torso.', 'Twisting toward the cable or letting the shoulder roll forward.'],
    ['Push-up', 'Bodyweight', 'Start with your body in a straight line. Bring the chest toward the floor, then press the floor away.', 'Letting the hips sag or leading with the chin.', ['Pushup', 'Pushups', 'Push-ups']],
    ['Incline push-up', ['Bodyweight', 'Bench'], 'Place your hands on a stable bench. Lower your chest toward its edge and push back up.', 'Using a surface that can slide or bending only at the hips.'],
    ['Knee push-up', 'Bodyweight', 'Keep a straight line from shoulders to knees. Lower your chest between your hands, then press back up.', 'Leaving your hips behind as your chest descends.'],
    ['Decline push-up', ['Bodyweight', 'Bench'], 'Put your feet on a stable low bench. Lower your whole body together, then press back up.', 'Raising your hips or dropping your head toward the floor.'],
    ['Close-grip push-up', 'Bodyweight', 'Place your hands near shoulder width. Lower with elbows closer to your ribs and push back up.', 'Forcing hands too close together or letting elbows flare.'],
    ['Resistance band chest press', 'Resistance band', 'Anchor the band securely behind you at chest height. Press both handles forward and return under tension.', 'Using an unstable anchor or letting the band snap back.'],
  ]),
  ...exerciseFamily('Push', {
    primary: ['Chest'], secondary: ['Front deltoids'],
    actions: ['shoulderHorizontalAdduction'],
  }, [
    ['Dumbbell fly', ['Dumbbell', 'Bench'], 'Keep a slight elbow bend. Open your arms in a wide arc, then bring them back over the chest.', 'Lowering beyond a controlled range or turning the fly into a press.', ['Dumbbell chest fly']],
    ['Incline dumbbell fly', ['Dumbbell', 'Bench'], 'Set a low incline and keep the elbow angle steady. Bring your hands together above the upper chest.', 'Letting the dumbbells fall behind the shoulders.'],
    ['Cable fly', 'Cable', 'Set the handles near chest height and step forward. Bring your hands together in an arc.', 'Swaying for momentum or changing the elbow bend each rep.', ['Cable crossover']],
    ['High-to-low cable fly', 'Cable', 'Start with high pulleys. Sweep the handles down and together in front of your torso.', 'Hunching or pulling the handles past your hips.'],
    ['Low-to-high cable fly', 'Cable', 'Start with low pulleys. Bring the handles up and together toward upper-chest height.', 'Shrugging or lifting past a range you can control.'],
    ['Pec deck fly', 'Machine', 'Set the seat so the handles line up near chest height. Bring the machine arms together smoothly.', 'Letting the arms spring backward at the end of a rep.', ['Pec deck']],
    ['Resistance band fly', 'Resistance band', 'With a secure anchor behind you, sweep your hands together while keeping a soft elbow bend.', 'Using an insecure anchor or snapping back to the start.'],
  ]),
  ...exerciseFamily('Push', {
    primary: ['Front deltoids', 'Side deltoids'], secondary: ['Triceps', 'Traps'],
    actions: ['elbowExtension'],
  }, [
    ['Overhead press', 'Barbell', 'Start with the bar at shoulder height. Press it overhead while keeping your ribs over your hips.', 'Using a large lower-back arch or pushing the bar far forward.', ['Shoulder press', 'Military press']],
    ['Dumbbell shoulder press', 'Dumbbell', 'Start with the dumbbells beside your shoulders. Press up evenly with your wrists over your forearms.', 'Leaning back or letting the dumbbells bang together.'],
    ['Seated dumbbell shoulder press', ['Dumbbell', 'Bench'], 'Sit against the pad and press the dumbbells overhead in a controlled path.', 'Sliding forward on the seat or arching away from the pad.'],
    ['Machine shoulder press', 'Machine', 'Adjust the seat so the handles start around shoulder height. Press up and lower with control.', 'Shrugging into the handles or dropping the stack.'],
    ['Neutral-grip dumbbell shoulder press', 'Dumbbell', 'Face your palms toward each other. Keep your elbows slightly forward and press upward.', 'Letting your ribs flare or letting the weights drift outward.'],
    ['Arnold press', 'Dumbbell', 'Begin with palms facing you. Rotate smoothly as you press, then reverse on the way down.', 'Forcing the rotation or using a quick swing to start.'],
    ['Resistance band overhead press', 'Resistance band', 'Stand on the center of the band. Hold both ends at shoulder height and press evenly.', 'Letting the band slip underfoot or leaning back as tension rises.'],
  ]),
  ...exerciseFamily('Push', {
    primary: ['Side deltoids', 'Front deltoids'], secondary: ['Triceps', 'Traps'],
    actions: ['shoulderAbduction', 'elbowExtension'],
  }, [
    ['Elbows-out shoulder press', 'Dumbbell', 'Set the elbows out to the sides in a comfortable plane. Press both dumbbells up and return smoothly.', 'Forcing the elbows behind you or using a back arch.', ['Shoulder press (elbows out)']],
  ]),
  ...exerciseFamily('Push', {
    primary: ['Front deltoids'], secondary: ['Triceps', 'Serratus anterior'],
    actions: ['shoulderFlexion', 'elbowExtension'],
  }, [
    ['Half-kneeling landmine press', ['Barbell', 'Landmine attachment'], 'Kneel on one knee with the bar secured in a landmine base. Press the free end up and forward.', 'Rotating the torso or using an unsecured bar.'],
    ['Standing landmine press', ['Barbell', 'Landmine attachment'], 'Use a secured landmine base. Hold the free end near your shoulder and press up and forward.', 'Leaning backward or driving with the legs.'],
  ]),
  ...exerciseFamily('Push', {
    primary: ['Side deltoids'], secondary: ['Traps', 'Rotator cuff'],
    actions: ['shoulderAbduction'],
  }, [
    ['Lateral raise', 'Dumbbell', 'Lift the arms out to the sides with a soft elbow bend, then lower with control.', 'Swinging the torso or shrugging to finish.', ['Dumbbell lateral raise']],
    ['Cable lateral raise', 'Cable', 'Stand beside a low pulley. Raise the working arm out to the side without leaning.', 'Letting the cable yank your arm down.'],
    ['Machine lateral raise', 'Machine', 'Adjust the pads so they sit near the elbows. Lift out to the sides at a steady speed.', 'Driving the pads with your hands or lifting your shoulders.'],
    ['Resistance band lateral raise', 'Resistance band', 'Stand securely on the band. Lift out to the sides and return slowly.', 'Swinging your hips or relaxing the band abruptly.'],
    ['Side-lying lateral raise', ['Dumbbell', 'Bench'], 'Lie on one side and raise the top arm in an arc, keeping your torso still.', 'Rolling backward or bending your elbow to move the load.'],
  ]),
  ...exerciseFamily('Push', {
    primary: ['Front deltoids'], secondary: ['Chest', 'Traps'],
    actions: ['shoulderFlexion'],
  }, [
    ['Dumbbell front raise', 'Dumbbell', 'Lift the weights in front to around shoulder height. Lower them without rocking back.', 'Popping your hips forward or lifting higher by arching.'],
    ['Cable front raise', 'Cable', 'Stand facing away from a low pulley. Lift the handle in front with a soft elbow bend.', 'Leaning away from the pulley or letting the handle drop.'],
    ['Plate front raise', 'Weight plate', 'Hold a weight plate with both hands. Raise it toward shoulder height, then lower slowly.', 'Swinging the plate or tipping it forward.'],
  ]),
  ...exerciseFamily('Push', {
    primary: ['Serratus anterior'], secondary: ['Chest', 'Abdominals'],
    actions: ['scapularProtraction'],
  }, [
    ['Scapular push-up', 'Bodyweight', 'From a high plank, keep the elbows straight. Let your shoulder blades come together, then spread them by pressing the floor away.', 'Bending the elbows or letting the hips sag.'],
    ['Supine dumbbell punch', ['Dumbbell', 'Bench'], 'Lie on your back with one arm pointing up. Reach the dumbbell slightly higher by moving the shoulder blade, then return.', 'Bending the elbow or twisting your ribs.'],
  ]),
]

export const pullExercises = [
  ...exerciseFamily('Pull', {
    primary: ['Lats'], secondary: ['Biceps', 'Upper back', 'Forearms'],
    actions: ['shoulderAdduction', 'elbowFlexion'],
  }, [
    ['Lat pulldown', 'Cable', 'Secure your thighs under the pad. Pull the bar toward your upper chest and return slowly.', 'Pulling behind the neck or swinging your torso.', ['Lat pull-down', 'Pulldown']],
    ['Wide-grip lat pulldown', 'Cable', 'Take a comfortable grip wider than your shoulders. Pull your elbows down as the bar approaches the upper chest.', 'Gripping so wide that you lose a controlled range.'],
    ['Single-arm lat pulldown', 'Cable', 'Sit below the pulley and pull one elbow down toward your side. Keep the torso steady.', 'Side-bending or twisting to move the handle.'],
    ['Pull-up', 'Pull-up bar', 'Use an overhand grip. Pull the elbows down until your chin clears the bar within a comfortable range.', 'Kicking with the legs or craning your neck.', ['Pullup', 'Pullups', 'Pull-ups']],
    ['Assisted pull-up', 'Machine', 'Set the assistance and place your knees or feet on the support. Pull up smoothly, then lower under control.', 'Bouncing on the support or rushing the descent.'],
    ['Band-assisted pull-up', ['Pull-up bar', 'Resistance band'], 'With a securely attached band, enter the support under control and pull your elbows down.', 'Using a damaged band or stepping out while it is stretched.'],
  ]),
  ...exerciseFamily('Pull', {
    primary: ['Lats', 'Biceps'], secondary: ['Upper back', 'Forearms'],
    actions: ['elbowFlexion', 'shoulderExtension'],
  }, [
    ['Chin-up', 'Pull-up bar', 'Use a palms-toward-you grip. Bring your torso toward the bar, then lower with control.', 'Swinging or letting the shoulders drop suddenly.', ['Chinup', 'Chin-ups']],
    ['Neutral-grip pull-up', 'Pull-up bar', 'Use parallel handles. Pull the elbows toward your sides and return slowly.', 'Using a leg kick or stretching the neck to finish.'],
    ['Close-grip lat pulldown', 'Cable', 'Use a close neutral handle. Pull it toward the upper chest with elbows close to your body.', 'Turning the movement into a backward lean.'],
    ['Underhand lat pulldown', 'Cable', 'Take an underhand grip near shoulder width. Pull toward the chest without swinging.', 'Curling the wrists or jerking the handle down.'],
  ]),
  ...exerciseFamily('Pull', {
    primary: ['Upper back', 'Lats'], secondary: ['Biceps', 'Rear deltoids', 'Forearms'],
    actions: ['elbowFlexion'],
  }, [
    ['Row', ['Dumbbell', 'Barbell', 'Cable'], 'Start from a stable position. Draw the elbows back and lower the load smoothly.', 'Twisting or using a sudden torso swing.', ['Cable row', 'Seated row']],
    ['Dumbbell row', 'Dumbbell', 'Support yourself or hinge with a steady torso. Pull the dumbbell back, then lower it under control.', 'Turning your trunk to lift the weight.'],
    ['Barbell row', 'Barbell', 'Hinge at the hips and hold your torso steady. Pull the bar toward your torso and lower it.', 'Standing up during the pull or bouncing the bar.', ['Bent-over barbell row']],
    ['Chest-supported dumbbell row', ['Dumbbell', 'Bench'], 'Lean against an incline bench with arms hanging. Draw the elbows back while keeping your chest on the pad.', 'Lifting your chest off the pad or shrugging.'],
    ['Machine row', 'Machine', 'Set the seat and support so you can reach comfortably. Pull the handles back and let them return slowly.', 'Jerking off the pad or cutting the return short.'],
    ['Inverted row', ['Bodyweight', 'Fixed bar'], 'Use a securely fixed low bar. Keep your body straight as you pull your chest toward it.', 'Dropping the hips or reaching with your chin.', ['Bodyweight row']],
    ['Suspension row', 'Suspension trainer', 'With the straps secured, lean back in a straight line. Pull the handles toward your ribs.', 'Using loose straps or bending at the waist.'],
    ['Resistance band row', 'Resistance band', 'Anchor the band securely in front. Pull your elbows back and return without losing your stance.', 'Leaning backward or letting the band snap.'],
    ['Pendlay row', 'Barbell', 'Set the bar on the floor between reps. With a steady hinge, pull it toward your torso and return it to the floor.', 'Raising the torso with the bar or bouncing the plates.'],
    ['T-bar row', 'Barbell', 'Use a stable T-bar or landmine setup. Pull the handle toward your torso from a steady hip hinge.', 'Rocking back or letting the far end of the bar shift.'],
  ]),
  ...exerciseFamily('Pull', {
    primary: ['Upper back', 'Lats'], secondary: ['Biceps', 'Rear deltoids'],
    actions: ['scapularRetraction', 'elbowFlexion'],
  }, [
    ['Seated cable row', 'Cable', 'Sit tall and pull the handle toward your torso. Let the shoulder blades glide as you return.', 'Rocking backward or pulling without a controlled reach.'],
    ['Chest-supported machine row', 'Machine', 'Keep your chest on the pad. Pull the handles back as the shoulder blades draw together.', 'Using a torso swing or rounding off the pad.'],
  ]),
  ...exerciseFamily('Pull', {
    primary: ['Lats'], secondary: ['Biceps', 'Upper back', 'Rear deltoids'],
    actions: ['shoulderExtension', 'elbowFlexion'],
  }, [
    ['Elbows-tucked row', 'Dumbbell', 'Pull with the elbows close to the body, toward the hips. Return without turning the torso.', 'Flaring the elbows or twisting during the pull.', ['Row (elbows tucked)']],
  ]),
  ...exerciseFamily('Pull', {
    primary: ['Rear deltoids', 'Upper back'], secondary: ['Biceps', 'Traps'],
    actions: ['shoulderHorizontalAbduction', 'elbowFlexion'],
  }, [
    ['Elbows-out row', 'Dumbbell', 'Pull the elbows out to the sides in a comfortable plane, then lower slowly.', 'Pulling the elbows too far behind the torso or shrugging.', ['Row (elbows out)']],
    ['Chest-supported rear-delt row', ['Dumbbell', 'Bench'], 'Rest your chest on an incline bench and pull your elbows out and back.', 'Lifting off the pad or turning the row into a shrug.'],
  ]),
  ...exerciseFamily('Pull', {
    primary: ['Rear deltoids', 'Upper back'], secondary: ['Traps', 'Rotator cuff'],
    actions: ['shoulderHorizontalAbduction', 'scapularRetraction'],
  }, [
    ['Dumbbell reverse fly', 'Dumbbell', 'Hinge at the hips and keep a soft elbow bend. Sweep the arms out and return slowly.', 'Swinging the weights or changing the elbow bend.', ['Bent-over reverse fly']],
    ['Reverse pec deck', 'Machine', 'Face the pad with handles near shoulder height. Open the arms out with a steady elbow angle.', 'Arching away from the pad or forcing extra range.'],
    ['Cable reverse fly', 'Cable', 'Take the opposite handles in front of you, then open your arms to each side.', 'Twisting the torso or jerking across the body.'],
    ['Band pull-apart', 'Resistance band', 'Hold the band in front at chest height. Spread your hands apart without bending the elbows much.', 'Arching the back or bringing the arms high to gain range.'],
  ]),
  ...exerciseFamily('Pull', {
    primary: ['Rear deltoids', 'Upper back', 'Rotator cuff'], secondary: ['Biceps', 'Traps'],
    actions: ['elbowFlexion', 'shoulderHorizontalAbduction', 'shoulderExternalRotation', 'scapularRetraction'],
  }, [
    ['Cable face pull', 'Cable', 'Pull a rope toward eye level and finish with your hands apart near your ears.', 'Leaning back or pulling low toward your chest.', ['Face pull']],
    ['Band face pull', 'Resistance band', 'Use a secure anchor at face height. Pull the band toward your face and separate your hands.', 'Using a weak anchor or arching to finish the pull.'],
  ]),
  ...exerciseFamily('Pull', {
    primary: ['Lats'], secondary: ['Chest', 'Triceps'],
    actions: ['shoulderExtension'],
  }, [
    ['Straight-arm cable pulldown', 'Cable', 'With a slight elbow bend, sweep the handle from in front of you toward your thighs.', 'Bending the elbows more as the handle comes down.', ['Straight-arm pulldown']],
    ['Dumbbell pullover', ['Dumbbell', 'Bench'], 'Lie on a bench and lower the dumbbell behind your head in a controlled arc. Bring it back over the chest.', 'Flaring your ribs or lowering beyond a comfortable range.'],
    ['Machine pullover', 'Machine', 'Set the seat to align with the machine pivot. Bring the arm pad forward and down, then return slowly.', 'Letting the stack pull you abruptly into the stretch.'],
  ]),
  ...exerciseFamily('Pull', {
    primary: ['Traps'], secondary: ['Upper back', 'Forearms'],
    actions: ['scapularElevation'],
  }, [
    ['Dumbbell shrug', 'Dumbbell', 'Hold the weights at your sides. Lift the shoulders straight up, pause, then lower.', 'Rolling the shoulders or bending the elbows.'],
    ['Barbell shrug', 'Barbell', 'Hold the bar in front. Lift the shoulders without using a knee dip, then lower.', 'Bouncing through the knees or jutting the chin.'],
    ['Cable shrug', 'Cable', 'Stand over the low pulley and raise your shoulders in a straight path.', 'Tilting your torso or shaking the handle up.'],
  ]),
  ...exerciseFamily('Pull', {
    primary: ['Lats', 'Traps'],
    secondary: ['Upper back', 'Forearms'],
    actions: ['scapularDepression'],
  }, [
    ['Scapular pull-up', 'Pull-up bar', 'Hang with straight elbows and draw the shoulders down slightly, raising the body a little. Return with control.', 'Bending the elbows or swinging your legs.'],
  ]),
]
