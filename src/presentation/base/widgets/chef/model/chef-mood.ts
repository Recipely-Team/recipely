/** What the chef is doing — each mood is a pose and a looping animation. */
export const ChefMood = {
  Idle: 'idle',
  Listening: 'listening',
  Speaking: 'speaking',
  Thinking: 'thinking',
  Sleeping: 'sleeping',
  Happy: 'happy',
  Hello: 'hello',
  Goodbye: 'goodbye',
  Surprised: 'surprised',
  Confused: 'confused',
  Sorry: 'sorry',
  Working: 'working',
  Success: 'success',
} as const;

export type ChefMoodType = (typeof ChefMood)[keyof typeof ChefMood];
