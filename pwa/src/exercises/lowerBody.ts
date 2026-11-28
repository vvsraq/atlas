import { exerciseFamily } from './types.ts'

export const lowerBodyExercises = [
  ...exerciseFamily('Lower body', {
    primary: ['Quadriceps', 'Glutes'], secondary: ['Adductors', 'Abdominals'],
    actions: ['hipExtension', 'kneeExtension'],
  }, [
    ['Squat', 'Bodyweight', 'Bend at the hips and knees. Keep pressure through your whole foot and stand back up.', 'Rising onto the toes or letting the knees fall inward.', ['Squats', 'Bodyweight squat', 'Air squat']],
    ['Barbell squat', 'Barbell', 'Set the bar across your upper back. Lower by bending hips and knees, then stand with both feet grounded.', 'Letting the bar roll toward the neck or shifting onto your toes.', ['Back squat', 'Barbell back squat']],
    ['Front squat', 'Barbell', 'Support the bar on the front of your shoulders. Keep your elbows lifted as you sit down and stand.', 'Letting the elbows fall so the bar rolls forward.'],
    ['Goblet squat', 'Dumbbell', 'Hold one dumbbell close to your chest. Bend your hips and knees, then stand with the weight centered.', 'Holding the dumbbell away from the torso.'],
    ['Kettlebell goblet squat', 'Kettlebell', 'Hold the kettlebell at your chest. Squat between your feet, then stand without shifting forward.', 'Letting the bell pull your shoulders forward.'],
    ['Box squat', ['Barbell', 'Bench'], 'Lower toward a stable box. Touch down under control, stay braced, and stand.', 'Dropping onto the box or rocking back before standing.'],
    ['Dumbbell squat', 'Dumbbell', 'Hold a dumbbell at each side. Bend your hips and knees, then stand without swinging the weights.', 'Letting the dumbbells tug your shoulders forward.'],
    ['Smith machine squat', 'Machine', 'Set the catches and choose a stance that fits the track. Bend your hips and knees, then press back up.', 'Ignoring the catches or forcing a stance that lifts the heels.'],
    ['Hack squat', 'Machine', 'Set your shoulders under the pads and keep your back supported. Lower the sled and press it up evenly.', 'Lifting your heels or losing contact with the pad.'],
    ['Leg press', 'Machine', 'Place both feet on the platform. Lower until you can keep your hips against the pad, then press through both feet.', 'Letting your hips roll off the pad or snapping the knees straight.'],
    ['Single-leg press', 'Machine', 'Place one foot on the platform and keep your pelvis level. Lower and press through that foot.', 'Twisting your pelvis or letting the knee drift inward.'],
    ['Belt squat', 'Machine', 'Attach the belt as directed and center your stance. Lower between your feet, then stand smoothly.', 'Letting the belt pull you forward or using the handles to lift.'],
    ['Wall sit to stand', 'Bodyweight', 'Slide down the wall to a controlled depth, then press through both feet to rise.', 'Dropping quickly or pushing on your thighs with your hands.'],
  ]),
  ...exerciseFamily('Lower body', {
    primary: ['Quadriceps', 'Glutes'], secondary: ['Hamstrings', 'Hip abductors'],
    actions: ['hipExtension', 'kneeExtension'],
  }, [
    ['Lunge', 'Bodyweight', 'Step into a split stance. Bend both knees, then push through the lead foot to return.', 'Letting the front knee fall inward or taking a step too narrow for balance.', ['Lunges']],
    ['Forward lunge', 'Bodyweight', 'Step forward and lower by bending both knees. Push through the front foot to stand back where you started.', 'Slamming the front foot down or losing balance on the return.'],
    ['Reverse lunge', 'Bodyweight', 'Step back and lower your rear knee toward the floor. Drive through the front foot to bring both feet together.', 'Pushing mainly from the rear foot.'],
    ['Walking lunge', 'Bodyweight', 'Step forward, lower under control, then rise and bring the trailing leg through for the next rep.', 'Rushing the transition or letting the feet land on one line.'],
    ['Dumbbell reverse lunge', 'Dumbbell', 'Hold the weights at your sides and step back. Lower smoothly and drive back up through the lead foot.', 'Letting the dumbbells swing or the lead foot roll inward.'],
    ['Split squat', 'Bodyweight', 'Keep your feet in a fixed split stance. Lower straight down, then press through the front foot.', 'Stepping between reps or shifting nearly all weight to the rear leg.'],
    ['Dumbbell split squat', 'Dumbbell', 'Hold weights at your sides in a steady split stance. Lower under control and stand without moving your feet.', 'Rocking forward and backward instead of moving vertically.'],
    ['Bulgarian split squat', ['Bodyweight', 'Bench'], 'Rest your rear foot on a low stable bench. Bend the front hip and knee, then stand through the front foot.', 'Using a support that is too high or pushing hard with the rear leg.', ['Rear-foot-elevated split squat']],
    ['Step-up', ['Bodyweight', 'Bench'], 'Set your whole lead foot on a stable step. Stand through that leg and lower slowly.', 'Jumping off the trailing foot or dropping on the descent.'],
    ['Dumbbell step-up', ['Dumbbell', 'Bench'], 'Hold weights quietly at your sides. Stand on a stable step using the lead leg, then lower under control.', 'Choosing a step that forces your hips to twist.'],
  ]),
  ...exerciseFamily('Lower body', {
    primary: ['Quadriceps', 'Glutes', 'Adductors'], secondary: ['Hip abductors', 'Hamstrings'],
    actions: ['hipExtension', 'kneeExtension'],
  }, [
    ['Lateral lunge', 'Bodyweight', 'Step sideways and sit back over the stepping leg. Press that foot into the floor to return.', 'Rolling the stepping foot inward or twisting your chest away.', ['Side lunge']],
    ['Dumbbell lateral lunge', 'Dumbbell', 'Hold the dumbbell at your chest. Step sideways, lower over the stepping leg, and return smoothly.', 'Dropping the chest or rushing the change of direction.'],
  ]),
  ...exerciseFamily('Lower body', {
    primary: ['Hamstrings', 'Glutes'], secondary: ['Spinal erectors', 'Forearms'],
    actions: ['hipExtension'],
  }, [
    ['Romanian deadlift', 'Barbell', 'Soften your knees, then send your hips back with the bar close to your legs. Stand by bringing your hips forward.', 'Turning it into a squat or dropping past your controlled hinge.', ['RDL', 'Barbell Romanian deadlift']],
    ['Dumbbell Romanian deadlift', 'Dumbbell', 'Keep both dumbbells close to your thighs. Push your hips back and stand when your hamstrings limit the descent.', 'Lowering by rounding your back or letting the weights swing.'],
    ['Single-leg Romanian deadlift', 'Dumbbell', 'Hinge over one planted leg while the other reaches back. Keep the hips facing down as you return.', 'Opening the hips or locking the standing knee.', ['Single-leg RDL']],
    ['Kickstand Romanian deadlift', 'Dumbbell', 'Set one foot back lightly for balance. Hinge over the front leg with the weights close.', 'Shifting too much weight onto the support foot.', ['B-stance RDL']],
  ]),
  ...exerciseFamily('Lower body', {
    primary: ['Hamstrings', 'Glutes'], secondary: ['Spinal erectors', 'Abdominals'],
    actions: ['hipExtension'],
  }, [
    ['Good morning', 'Barbell', 'With the bar supported across the upper back, soften your knees and hinge through the hips. Stand smoothly.', 'Forcing depth or letting the bar shift up the neck.'],
    ['Resistance band good morning', 'Resistance band', 'Stand securely on the band and place it across the upper back below the neck. Hinge and stand under control.', 'Letting the band ride up toward the neck.'],
    ['Cable pull-through', 'Cable', 'Face away from a low cable with a rope between your legs. Hinge, then bring your hips forward to stand.', 'Pulling with the arms or leaning back at the finish.'],
    ['Hip-focused back extension', 'Machine', 'Set the pad below the hip crease. Bend at the hips and rise until your torso is in line with your legs.', 'Rounding repeatedly or lifting far above the line of your legs.', ['45-degree hip extension']],
  ]),
  ...exerciseFamily('Lower body', {
    primary: ['Glutes', 'Hamstrings', 'Quadriceps'], secondary: ['Spinal erectors', 'Forearms'],
    actions: ['hipExtension', 'kneeExtension'],
  }, [
    ['Deadlift', 'Barbell', 'Set the bar over the middle of your feet. Lift by straightening hips and knees, then return it close to your legs.', 'Jerking the bar off the floor or leaning back at the top.', ['Deadlifts', 'Conventional deadlift', 'Barbell deadlift']],
    ['Sumo deadlift', 'Barbell', 'Take a wide stance and hold the bar inside your knees. Stand by pressing through both feet.', 'Setting your feet too wide to keep the knees and toes aligned.'],
    ['Trap bar deadlift', 'Barbell', 'Stand in the center of the frame and grip both handles evenly. Straighten hips and knees to lift.', 'Starting off-center or lifting one side first.', ['Hex bar deadlift']],
    ['Kettlebell deadlift', 'Kettlebell', 'Place the bell between your feet. Bend hips and knees to grip it, then stand with the bell centered.', 'Letting the bell drift forward or pulling with your arms.'],
    ['Dumbbell deadlift', 'Dumbbell', 'Start with the dumbbells close to your legs. Stand by extending your hips and knees, then lower under control.', 'Starting with the weights far away from your body.'],
  ]),
  ...exerciseFamily('Lower body', {
    primary: ['Glutes'], secondary: ['Hamstrings', 'Abdominals'],
    actions: ['hipExtension'],
  }, [
    ['Hip thrust', ['Barbell', 'Bench'], 'Support your upper back on a stable bench and pad the bar. Drive through your feet until hips extend, then lower.', 'Arching the lower back to gain height.', ['Barbell hip thrust']],
    ['Dumbbell hip thrust', ['Dumbbell', 'Bench'], 'Support your upper back on a bench and steady a dumbbell across your hips. Lift and lower your hips smoothly.', 'Letting the bench slide or lifting through the lower back.'],
    ['Machine hip thrust', 'Machine', 'Adjust the pad against your hips. Keep your feet planted as you raise and lower the pad.', 'Placing the pad on your abdomen or bouncing at the bottom.'],
    ['Glute bridge', 'Bodyweight', 'Lie with your knees bent and feet planted. Lift your hips until your shoulders, hips, and knees line up.', 'Pushing through the toes or over-arching your back.'],
    ['Single-leg glute bridge', 'Bodyweight', 'Keep one foot planted and lift your hips with that leg. Hold your pelvis level as you lower.', 'Letting one hip drop or using the free leg for momentum.'],
    ['Dumbbell glute bridge', 'Dumbbell', 'Steady a dumbbell across the hips. Press through your feet to lift, then lower smoothly.', 'Letting the dumbbell roll or pressing unevenly through your feet.'],
  ]),
  ...exerciseFamily('Lower body', {
    primary: ['Quadriceps'], secondary: ['Abdominals'],
    actions: ['kneeExtension'],
  }, [
    ['Leg extension', 'Machine', 'Align your knees with the machine pivot and place the pad above the ankles. Straighten the knees and lower slowly.', 'Kicking the pad or lifting your hips off the seat.', ['Seated leg extension']],
    ['Single-leg extension', 'Machine', 'Set the pad above the ankle of the working leg. Straighten that knee without shifting your hips.', 'Twisting or dropping the stack at the bottom.'],
    ['Band leg extension', 'Resistance band', 'Sit securely with a band anchored behind your ankle. Straighten your knee and return slowly.', 'Using a loose anchor or lifting your thigh off the seat.'],
  ]),
  ...exerciseFamily('Lower body', {
    primary: ['Hamstrings'], secondary: ['Calves'],
    actions: ['kneeFlexion'],
  }, [
    ['Leg curl', 'Machine', 'Align your knees with the pivot. Bend them against the pad, then return with control.', 'Lifting your hips to finish the curl.', ['Hamstring curl']],
    ['Seated leg curl', 'Machine', 'Secure your thighs under the pad. Pull your heels down and back, then slowly straighten the knees.', 'Slouching or kicking back against the stack.'],
    ['Lying leg curl', 'Machine', 'Lie face down and curl the heels toward you with your pelvis on the pad.', 'Lifting your hips or forcing the pad too far up.'],
    ['Standing single-leg curl', 'Machine', 'Stand against the support and bend one knee. Keep that thigh still as you return.', 'Swinging the thigh backward to move the pad.'],
    ['Stability ball leg curl', 'Stability ball', 'Lie back with your heels on the ball. Lift your hips slightly and roll the ball in by bending your knees.', 'Dropping your hips or jerking the ball toward you.'],
    ['Prone band leg curl', 'Resistance band', 'Lie face down with the band securely anchored. Curl your heels toward you while keeping your thighs down.', 'Arching the back or letting the band recoil.'],
  ]),
  ...exerciseFamily('Lower body', {
    primary: ['Calves'], secondary: ['Tibialis posterior'],
    actions: ['anklePlantarflexion'],
  }, [
    ['Calf raise', 'Bodyweight', 'Stand tall, lift your heels, and lower slowly with even pressure through the balls of your feet.', 'Bouncing or rolling onto the outside of your feet.'],
    ['Standing calf raise', 'Machine', 'Set the shoulder pads and stand on the platform. Raise your heels and lower under control.', 'Bending the knees to bounce the load upward.'],
    ['Seated calf raise', 'Machine', 'Place the pad across the lower thighs. Raise your heels without lifting your thighs away from the pad.', 'Bouncing at the bottom or shifting the feet.'],
    ['Single-leg calf raise', 'Bodyweight', 'Use a stable support for balance. Raise and lower one heel at a time.', 'Pushing off the free foot or turning the ankle outward.'],
    ['Dumbbell calf raise', 'Dumbbell', 'Hold the weights at your sides and raise both heels. Pause briefly, then lower.', 'Rocking the torso or rushing through the range.'],
  ]),
  ...exerciseFamily('Lower body', {
    primary: ['Shins'], secondary: ['Toe extensors'],
    actions: ['ankleDorsiflexion'],
  }, [
    ['Wall tibialis raise', 'Bodyweight', 'Lean lightly against a wall with your heels down. Lift your toes toward your shins, then lower.', 'Lifting your heels or rocking your hips.', ['Tibialis raise']],
  ]),
  ...exerciseFamily('Lower body', {
    primary: ['Hip abductors'], secondary: ['Glutes', 'Abdominals'],
    actions: ['hipAbduction'],
  }, [
    ['Machine hip abduction', 'Machine', 'Sit tall and press the thigh pads apart. Let them return under control.', 'Rocking forward or letting the stack drop.'],
    ['Standing cable hip abduction', 'Cable', 'Stand sideways to a low pulley and move the working leg out to the side with your pelvis level.', 'Leaning to the side or turning the foot far outward.'],
    ['Side-lying hip abduction', 'Bodyweight', 'Lie on your side with hips stacked. Lift the top leg and lower it without rolling back.', 'Opening the pelvis toward the ceiling.'],
    ['Lateral band walk', 'Resistance band', 'Keep gentle tension on the band. Take short sideways steps while your knees track over your feet.', 'Dragging the trailing foot until the band goes slack.', ['Side band walk']],
  ]),
  ...exerciseFamily('Lower body', {
    primary: ['Adductors'], secondary: ['Glutes', 'Abdominals'],
    actions: ['hipAdduction'],
  }, [
    ['Machine hip adduction', 'Machine', 'Sit tall and bring the thigh pads together slowly. Return without letting the stack slam.', 'Using an opening range you cannot control.'],
    ['Standing cable hip adduction', 'Cable', 'Use an ankle cuff at a low pulley and bring the working leg toward the midline without rotating.', 'Swinging across the body or tilting the pelvis.'],
    ['Side-lying hip adduction', 'Bodyweight', 'Lie on your side, cross the upper leg in front for support, and lift the lower leg.', 'Rolling your pelvis backward to lift higher.'],
  ]),
  ...exerciseFamily('Lower body', {
    primary: ['Hip abductors', 'Glutes'], secondary: ['Obliques'],
    actions: ['hipExternalRotation'],
  }, [
    ['Clamshell', 'Bodyweight', 'Lie on your side with knees bent. Keep the feet together and lift the top knee without rolling back.', 'Turning your trunk to make the opening larger.'],
    ['Banded clamshell', 'Resistance band', 'Place a loop above the knees. Open the top knee against the band while keeping the pelvis stacked.', 'Rocking backward or snapping the knees together.'],
  ]),
]
