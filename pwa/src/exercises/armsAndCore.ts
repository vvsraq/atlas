import { exerciseFamily } from './types.ts'

export const armExercises = [
  ...exerciseFamily('Arms', {
    primary: ['Biceps'], secondary: ['Forearms'], actions: ['elbowFlexion'],
  }, [
    ['Bicep curl', 'Dumbbell', 'Keep your upper arms by your sides. Curl the dumbbells up without swinging and lower them fully.', 'Leaning back or letting your elbows drift forward.', ['Biceps curl', 'Dumbbell curl']],
    ['Barbell curl', 'Barbell', 'Hold the bar with an underhand grip. Curl it toward your chest while keeping your elbows close.', 'Rocking your torso or bending your wrists back.'],
    ['EZ-bar curl', 'Barbell', 'Use an angled grip that feels comfortable. Keep the elbows near your sides as you curl.', 'Using hip drive or changing grip partway through a rep.'],
    ['Incline dumbbell curl', ['Dumbbell', 'Bench'], 'Sit on an incline bench and let your arms hang. Curl without bringing your elbows forward.', 'Lifting your shoulders off the pad.'],
    ['Dumbbell preacher curl', ['Dumbbell', 'Bench'], 'Rest your upper arm on the preacher pad. Bend your elbow and lower the weight slowly.', 'Bouncing at the bottom or letting the arm lift off the pad.'],
    ['Machine preacher curl', 'Machine', 'Adjust the seat so your upper arms rest fully on the pad. Curl the handles with a steady torso.', 'Sliding up the seat to help with the curl.'],
    ['Concentration curl', 'Dumbbell', 'Brace your upper arm against your inner thigh. Curl the dumbbell without moving that contact point.', 'Twisting your shoulders to raise the weight.'],
    ['Cable curl', 'Cable', 'Face a low pulley and curl the handle toward you with your upper arms quiet.', 'Leaning back or stepping away during the rep.'],
    ['Bayesian cable curl', 'Cable', 'Face away from a low pulley with your working arm slightly behind you. Curl from the elbow while keeping your torso stable.', 'Letting the cable pull the shoulder too far back.'],
    ['Resistance band curl', 'Resistance band', 'Stand on the band and curl both ends smoothly. Keep tension as you lower.', 'Letting the band slip or snapping it back down.'],
    ['Hammer curl', 'Dumbbell', 'Hold your palms facing in. Bend the elbows and lower without rotating the weights.', 'Pushing the hips forward to start the curl.', ['Dumbbell hammer curl']],
    ['Rope hammer curl', 'Cable', 'Take a neutral grip on a low rope. Curl it up while keeping your elbows at your sides.', 'Pulling your shoulders forward or spreading the rope excessively.'],
  ]),
  ...exerciseFamily('Arms', {
    primary: ['Forearms'], secondary: ['Biceps'], actions: ['elbowFlexion'],
  }, [
    ['Reverse barbell curl', 'Barbell', 'Use an overhand grip and curl the bar while keeping wrists in line with your forearms.', 'Bending the wrists to raise the bar.', ['Reverse curl']],
    ['Cable reverse curl', 'Cable', 'Take an overhand grip on a low cable bar. Bend your elbows without rocking back.', 'Breaking the wrists or turning the rep into a row.'],
  ]),
  ...exerciseFamily('Arms', {
    primary: ['Triceps'], secondary: ['Forearms'], actions: ['elbowExtension'],
  }, [
    ['Triceps pushdown', 'Cable', 'Pin your elbows near your sides. Straighten them downward, then return without moving your upper arms.', 'Leaning your bodyweight onto the handle.', ['Tricep pushdown', 'Triceps pressdown', 'Triceps extension']],
    ['Rope triceps pushdown', 'Cable', 'Hold a rope attachment and press it down by straightening the elbows. Return under control.', 'Pulling the elbows behind your body or moving the shoulders.'],
    ['Single-arm cable pushdown', 'Cable', 'Set the pulley high and straighten one elbow toward your side. Return slowly.', 'Rotating your torso for leverage.'],
    ['Overhead cable triceps extension', 'Cable', 'Face away from a low pulley with your elbows up. Straighten your elbows without moving the upper arms.', 'Arching your back or pulling the elbows far apart.'],
    ['Overhead dumbbell triceps extension', 'Dumbbell', 'Support the dumbbell with both hands overhead. Bend at the elbows, then extend them smoothly.', 'Flaring the ribs or lowering beyond a controlled range.'],
    ['Lying EZ-bar triceps extension', ['Barbell', 'Bench'], 'Lie on a bench with the bar above you. Bend your elbows to lower, then straighten them without rocking your upper arms.', 'Letting the bar fall quickly or letting your elbows spread.', ['Skull crusher']],
    ['Dumbbell triceps kickback', 'Dumbbell', 'Hinge and keep the upper arm beside your torso. Straighten the elbow, then lower slowly.', 'Swinging the shoulder or doing the rep from the wrist.'],
    ['Band triceps pushdown', 'Resistance band', 'Use a secure high anchor. Straighten the elbows and return under tension.', 'Using a loose anchor or letting the band recoil.'],
  ]),
  ...exerciseFamily('Arms', {
    primary: ['Forearms'], secondary: ['Finger flexors'], actions: ['wristFlexion'],
  }, [
    ['Dumbbell wrist curl', ['Dumbbell', 'Bench'], 'Rest your forearm palm-up on a bench or thigh. Curl at the wrist and lower without lifting the forearm.', 'Using your elbow or bouncing at the bottom.'],
    ['Barbell wrist curl', 'Barbell', 'Support both forearms with palms up. Flex the wrists together and lower smoothly.', 'Rolling the bar uncontrollably into your fingertips.'],
  ]),
  ...exerciseFamily('Arms', {
    primary: ['Forearms'], secondary: ['Finger flexors'], actions: ['wristExtension'],
  }, [
    ['Reverse dumbbell wrist curl', ['Dumbbell', 'Bench'], 'Support your forearm palm-down and lift the back of your hand. Lower without moving your elbow.', 'Lifting the forearm to create more range.'],
    ['Barbell reverse wrist curl', 'Barbell', 'Support your forearms and use an overhand grip. Raise and lower the bar at the wrists.', 'Swinging out of the bottom or moving your shoulders.'],
  ]),
]

export const coreExercises = [
  ...exerciseFamily('Core', {
    primary: ['Abdominals'], secondary: ['Obliques'], actions: ['trunkFlexion'],
  }, [
    ['Crunch', 'Bodyweight', 'Lie with knees bent. Curl your ribs toward the pelvis until the shoulder blades lift, then lower.', 'Pulling on your head or turning the movement into a full sit-up.'],
    ['Reverse crunch', 'Bodyweight', 'Start with knees bent over your hips. Curl the pelvis slightly off the floor and return slowly.', 'Swinging the legs for momentum.'],
    ['Cable crunch', 'Cable', 'Kneel under a high rope. Bring your ribs toward your pelvis while keeping the hips relatively still.', 'Pulling with your arms or sitting back instead of curling.'],
    ['Machine crunch', 'Machine', 'Set the pads to fit. Curl through your trunk and slowly return to the start.', 'Jerking the handles or letting the stack drop.'],
    ['Stability ball crunch', 'Stability ball', 'Support your middle back on the ball with both feet planted. Curl up without letting the ball roll away.', 'Shifting the hips or pulling on your neck.'],
  ]),
  ...exerciseFamily('Core', {
    primary: ['Hip flexors', 'Abdominals'], secondary: ['Obliques'], actions: ['hipFlexion'],
  }, [
    ['Hanging knee raise', 'Pull-up bar', 'Hang steadily. Bring bent knees up without swinging and lower under control.', 'Kipping or dropping the legs between reps.'],
    ['Captain’s chair knee raise', 'Machine', 'Support your forearms on the pads. Raise bent knees while keeping your shoulders steady.', 'Pushing off the foot steps or arching as you lower.', ['Captain chair knee raise']],
    ['Lying bent-knee raise', 'Bodyweight', 'Lie on your back and bring bent knees toward your hips without letting your lower back arch.', 'Lowering your legs beyond a range you can control.'],
  ]),
  ...exerciseFamily('Core', {
    primary: ['Abdominals'], secondary: ['Obliques', 'Glutes'], actions: ['trunkAntiExtension'],
  }, [
    ['Forearm plank', 'Bodyweight', 'Set your elbows under your shoulders and hold a straight line while breathing steadily.', 'Letting your hips sag or holding your breath.', ['Plank']],
    ['High plank', 'Bodyweight', 'Set your hands under your shoulders. Hold a straight line through your torso and legs.', 'Shifting your shoulders far behind your hands or raising the hips.'],
    ['Dead bug', 'Bodyweight', 'Lie with your arms and knees raised. Reach opposite limbs away while keeping your ribs and pelvis steady.', 'Reaching so far that your lower back arches.'],
    ['Heel tap dead bug', 'Bodyweight', 'With knees bent above the hips, lower one heel toward the floor. Return before switching sides.', 'Rocking the pelvis each time a heel lowers.'],
    ['Ab wheel rollout', 'Ab wheel', 'From your knees, roll forward only as far as you can keep your trunk steady. Return with control.', 'Chasing distance by letting your back sag.'],
    ['Stability ball rollout', 'Stability ball', 'Kneel with your forearms on the ball. Roll it forward a short distance, then bring it back.', 'Losing rib and hip position or rolling too far.'],
    ['Hollow body hold', 'Bodyweight', 'Lie on your back and raise your shoulders and bent legs slightly. Hold while breathing steadily.', 'Straightening the legs before you can keep your trunk steady.'],
  ]),
  ...exerciseFamily('Core', {
    primary: ['Obliques', 'Abdominals'], secondary: ['Glutes'], actions: ['trunkAntiRotation'],
  }, [
    ['Pallof press', 'Cable', 'Stand sideways to a chest-height cable. Press the handle away while staying square to the front.', 'Turning toward the pulley or leaning away from it.', ['Cable anti-rotation press']],
    ['Resistance band Pallof press', 'Resistance band', 'Use a secure side anchor. Press the band away from your chest without turning.', 'Starting too far from the anchor or swinging the band.'],
    ['Plank shoulder tap', 'Bodyweight', 'From a high plank with feet apart, tap one shoulder at a time without rotating the hips.', 'Rocking side to side or rushing the taps.'],
    ['Bird dog', 'Bodyweight', 'From hands and knees, reach opposite arm and leg while keeping your pelvis level. Return slowly.', 'Lifting the leg so high that your back arches.', ['Quadruped opposite reach']],
  ]),
  ...exerciseFamily('Core', {
    primary: ['Obliques'], secondary: ['Abdominals', 'Hip abductors'], actions: ['trunkAntiLateralFlexion'],
  }, [
    ['Side plank', 'Bodyweight', 'Set your elbow under your shoulder. Lift your hips and hold your body in a straight line.', 'Letting your hips drop or rolling your chest down.'],
    ['Bent-knee side plank', 'Bodyweight', 'Stack your bent knees and support yourself on the lower forearm. Lift the hips and hold.', 'Lifting your upper shoulder toward your ear.'],
  ]),
  ...exerciseFamily('Core', {
    primary: ['Obliques'], secondary: ['Forearms', 'Abdominals'], actions: ['trunkAntiLateralFlexion'],
  }, [
    ['Suitcase carry', 'Dumbbell', 'Hold one dumbbell at your side. Walk with even steps and keep your shoulders level.', 'Leaning sideways to counterbalance the weight.', ['Single-arm farmer carry']],
    ['Suitcase march', 'Kettlebell', 'Hold a bell at one side and lift alternating feet in place. Keep your trunk upright.', 'Tilting your body or lifting your knees with a swing.'],
  ]),
  ...exerciseFamily('Core', {
    primary: ['Obliques'], secondary: ['Abdominals'], actions: ['trunkRotation'],
  }, [
    ['Cable wood chop', 'Cable', 'Stand sideways to a high pulley and guide the handle down and across. Let your hips turn comfortably with you.', 'Yanking with the arms or twisting only at the lower back.', ['High-to-low cable chop']],
    ['Cable lift', 'Cable', 'Start beside a low pulley. Guide the handle up and across as your torso turns smoothly.', 'Rushing the turn or leaning back as the handle rises.', ['Low-to-high cable chop']],
    ['Seated medicine ball rotation', 'Medicine ball', 'Sit tall with feet down. Turn your ribs with the ball held near your chest, then switch sides.', 'Slumping or swinging the ball instead of turning.'],
  ]),
  ...exerciseFamily('Core', {
    primary: ['Obliques'], secondary: ['Spinal erectors', 'Abdominals'], actions: ['trunkLateralFlexion'],
  }, [
    ['Dumbbell side bend', 'Dumbbell', 'Hold one weight at your side and bend slightly sideways. Return to upright without rotating.', 'Twisting forward or using a large uncontrolled range.'],
  ]),
]
