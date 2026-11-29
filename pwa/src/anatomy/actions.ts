import type { JointAction } from '../jointActions.ts'

type ActionEntry = {
  joint: string
  plane: string
  definition: string
  example: string
}

export const actionReference: Record<JointAction, ActionEntry> = {
  ankleDorsiflexion: {
    joint: 'Ankle', plane: 'Sagittal (front to back)',
    definition: 'Bring the top of the foot closer to the shin.',
    example: 'Lift your toes and forefoot while your heel stays on the floor.',
  },
  anklePlantarflexion: {
    joint: 'Ankle', plane: 'Sagittal (front to back)',
    definition: 'Point the foot away from the shin or raise the heel with the foot planted.',
    example: 'Rise onto your tiptoes to look over a fence.',
  },
  elbowExtension: {
    joint: 'Elbow', plane: 'Sagittal (front to back)',
    definition: 'Straighten the arm at the elbow.',
    example: 'Straighten your arm to push a door open.',
  },
  elbowFlexion: {
    joint: 'Elbow', plane: 'Sagittal (front to back)',
    definition: 'Bend the elbow so the forearm moves toward the upper arm.',
    example: 'Bring a cup to your mouth.',
  },
  hipAbduction: {
    joint: 'Hip', plane: 'Frontal (side to side)',
    definition: 'Move the thigh out to the side, away from the midline.',
    example: 'Step sideways around a puddle.',
  },
  hipAdduction: {
    joint: 'Hip', plane: 'Frontal (side to side)',
    definition: 'Move the thigh back toward the midline.',
    example: 'Bring your feet together after a side step.',
  },
  hipExtension: {
    joint: 'Hip', plane: 'Sagittal (front to back)',
    definition: 'Move the thigh behind the pelvis or straighten the hip from a bent position.',
    example: 'Straighten your hips as you stand from a chair.',
  },
  hipExternalRotation: {
    joint: 'Hip', plane: 'Transverse (rotation)',
    definition: 'Rotate the thigh so the front of the thigh turns away from the midline.',
    example: 'Let your knee point outward as you rest your ankle across the opposite thigh.',
  },
  hipFlexion: {
    joint: 'Hip', plane: 'Sagittal (front to back)',
    definition: 'Bring the thigh toward the front of the pelvis.',
    example: 'Lift your knee to step onto a curb.',
  },
  kneeExtension: {
    joint: 'Knee', plane: 'Sagittal (front to back)',
    definition: 'Straighten the leg at the knee.',
    example: 'Straighten your knee as you kick a ball forward.',
  },
  kneeFlexion: {
    joint: 'Knee', plane: 'Sagittal (front to back)',
    definition: 'Bend the knee so the heel moves closer to the back of the thigh.',
    example: 'Bend your knee to lift your foot behind you.',
  },
  scapularDepression: {
    joint: 'Shoulder blade on rib cage', plane: 'Frontal (vertical glide)',
    definition: 'Slide the shoulder blade down along the ribs.',
    example: 'Press your hands down on chair armrests and draw your shoulders away from your ears.',
  },
  scapularElevation: {
    joint: 'Shoulder blade on rib cage', plane: 'Frontal (vertical glide)',
    definition: 'Slide the shoulder blade up along the ribs.',
    example: 'Shrug your shoulders toward your ears.',
  },
  scapularProtraction: {
    joint: 'Shoulder blade on rib cage', plane: 'Transverse (around the ribs)',
    definition: 'Slide the shoulder blade forward and outward around the rib cage.',
    example: 'Reach a little farther for a box with your arm already straight.',
  },
  scapularRetraction: {
    joint: 'Shoulder blade on rib cage', plane: 'Transverse (around the ribs)',
    definition: 'Slide the shoulder blade back toward the spine.',
    example: 'Draw your shoulders back after reaching forward.',
  },
  shoulderAbduction: {
    joint: 'Shoulder (ball and socket)', plane: 'Frontal (side to side)',
    definition: 'Raise the upper arm out to the side.',
    example: 'Lift your arm sideways to put it into a jacket sleeve.',
  },
  shoulderAdduction: {
    joint: 'Shoulder (ball and socket)', plane: 'Frontal (side to side)',
    definition: 'Bring a side-raised upper arm back toward the body.',
    example: 'Squeeze a folder against your ribs with your upper arm.',
  },
  shoulderExtension: {
    joint: 'Shoulder (ball and socket)', plane: 'Sagittal (front to back)',
    definition: 'Move the upper arm backward or bring it down from a forward reach.',
    example: 'Reach behind you to grab a backpack strap.',
  },
  shoulderExternalRotation: {
    joint: 'Shoulder (ball and socket)', plane: 'Transverse (rotation with arm at side)',
    definition: 'Turn the upper arm outward around its long axis.',
    example: 'With your elbow bent and at your side, swing your forearm outward to gesture to someone.',
  },
  shoulderFlexion: {
    joint: 'Shoulder (ball and socket)', plane: 'Sagittal (front to back)',
    definition: 'Raise the upper arm forward and up.',
    example: 'Reach forward and up for a book on a high shelf.',
  },
  shoulderHorizontalAbduction: {
    joint: 'Shoulder (ball and socket)', plane: 'Transverse (across the body)',
    definition: 'Sweep a raised arm out to the side from in front of the chest.',
    example: 'Open your arms at shoulder height before giving a hug.',
  },
  shoulderHorizontalAdduction: {
    joint: 'Shoulder (ball and socket)', plane: 'Transverse (across the body)',
    definition: 'Sweep a raised arm from the side across the front of the chest.',
    example: 'Bring your arms around someone in a hug.',
  },
  shoulderInternalRotation: {
    joint: 'Shoulder (ball and socket)', plane: 'Transverse (rotation with arm at side)',
    definition: 'Turn the upper arm inward around its long axis.',
    example: 'With your elbow bent and at your side, swing your forearm across your belly.',
  },
  trunkExtension: {
    joint: 'Spine', plane: 'Sagittal (front to back)',
    definition: 'Straighten a rounded trunk or bend the spine backward.',
    example: 'Sit tall after slouching over a desk.',
  },
  trunkFlexion: {
    joint: 'Spine', plane: 'Sagittal (front to back)',
    definition: 'Round the spine forward, bringing the ribs closer to the pelvis.',
    example: 'Round your back as you curl forward to look at your lap.',
  },
  trunkLateralFlexion: {
    joint: 'Spine', plane: 'Frontal (side to side)',
    definition: 'Bend the spine toward one side.',
    example: 'Lean sideways to reach for something beside your chair.',
  },
  trunkRotation: {
    joint: 'Spine', plane: 'Transverse (rotation)',
    definition: 'Turn the rib cage relative to the pelvis.',
    example: 'Turn to look behind your chair while staying seated.',
  },
  wristExtension: {
    joint: 'Wrist', plane: 'Sagittal (forward and back in anatomical position)',
    definition: 'Bend the wrist toward the back of the hand.',
    example: 'Bend your hand back at the wrist to make a stop gesture.',
  },
  wristFlexion: {
    joint: 'Wrist', plane: 'Sagittal (forward and back in anatomical position)',
    definition: 'Bend the wrist toward the palm.',
    example: 'Wave by curling your hand toward the palm side of your forearm.',
  },
}
