// The emoji the picker offers, each with the name it's found and read out
// by. A curated set rather than all of Unicode: enough for a club chat,
// small enough to send to every phone.
export const EMOJI: {
  group: string;
  items: [emoji: string, name: string][];
}[] = [
  {
    group: "Faces",
    items: [
      ["😀", "grinning face"],
      ["😄", "smiling face"],
      ["😁", "beaming face"],
      ["😂", "face with tears of joy"],
      ["🤣", "rolling on the floor laughing"],
      ["😊", "blushing smile"],
      ["🙂", "slight smile"],
      ["😉", "winking face"],
      ["😍", "heart eyes"],
      ["😘", "blowing a kiss"],
      ["😎", "sunglasses face"],
      ["🤩", "star struck"],
      ["🥳", "party face"],
      ["🤔", "thinking face"],
      ["😅", "nervous laugh"],
      ["😬", "grimacing face"],
      ["🙃", "upside down face"],
      ["😴", "sleeping face"],
      ["😮", "surprised face"],
      ["😢", "crying face"],
      ["😭", "loudly crying face"],
      ["😤", "huffing face"],
      ["😡", "angry face"],
      ["🥵", "hot face"],
      ["🥶", "cold face"],
      ["🤯", "mind blown"],
      ["😱", "screaming face"],
      ["🤒", "ill face"],
      ["🫡", "saluting face"],
      ["👀", "eyes"],
    ],
  },
  {
    group: "Hands",
    items: [
      ["👍", "thumbs up"],
      ["👎", "thumbs down"],
      ["👏", "clapping hands"],
      ["🙌", "raised hands"],
      ["🙏", "folded hands"],
      ["💪", "flexed biceps"],
      ["👋", "waving hand"],
      ["🤝", "handshake"],
      ["✌️", "victory hand"],
      ["🤞", "crossed fingers"],
      ["👌", "OK hand"],
      ["🤷", "shrug"],
      ["🫶", "heart hands"],
      ["✋", "raised hand"],
    ],
  },
  {
    group: "Hearts and signs",
    items: [
      ["❤️", "red heart"],
      ["🧡", "orange heart"],
      ["💛", "yellow heart"],
      ["💚", "green heart"],
      ["💙", "blue heart"],
      ["💜", "purple heart"],
      ["💔", "broken heart"],
      ["🔥", "fire"],
      ["✨", "sparkles"],
      ["⭐", "star"],
      ["💯", "hundred points"],
      ["✅", "check mark"],
      ["❌", "cross mark"],
      ["❓", "question mark"],
      ["❗", "exclamation mark"],
      ["🔔", "bell"],
      ["💤", "sleeping"],
      ["💡", "light bulb"],
    ],
  },
  {
    group: "Celebration",
    items: [
      ["🎉", "party popper"],
      ["🎊", "confetti ball"],
      ["🥇", "gold medal"],
      ["🏆", "trophy"],
      ["🎂", "birthday cake"],
      ["🎁", "present"],
      ["🎈", "balloon"],
      ["🍾", "bottle with popping cork"],
    ],
  },
  {
    group: "Clubs",
    items: [
      ["🏃", "runner"],
      ["🚴", "cyclist"],
      ["🏊", "swimmer"],
      ["⚽", "football"],
      ["👟", "running shoe"],
      ["🔦", "torch"],
      ["⏱️", "stopwatch"],
      ["📚", "books"],
      ["📖", "open book"],
      ["🔖", "bookmark"],
      ["🎬", "clapper board"],
      ["🎟️", "tickets"],
      ["🍿", "popcorn"],
      ["🎮", "game controller"],
      ["🕹️", "joystick"],
      ["🎲", "dice"],
      ["🎧", "headphones"],
      ["🎵", "musical note"],
      ["📸", "camera"],
      ["📍", "pin"],
      ["📅", "calendar"],
      ["⏰", "alarm clock"],
    ],
  },
  {
    group: "Food and weather",
    items: [
      ["☕", "coffee"],
      ["🍵", "tea"],
      ["🍺", "beer"],
      ["🍷", "wine"],
      ["🍕", "pizza"],
      ["🍰", "cake"],
      ["🍌", "banana"],
      ["☀️", "sun"],
      ["🌧️", "rain"],
      ["❄️", "snowflake"],
      ["🌈", "rainbow"],
      ["🌙", "moon"],
    ],
  },
];

// The few offered without opening the picker.
export const QUICK_EMOJI = ["👍", "❤️", "😂", "🎉", "🙌"];

// Some emoji come with or without a "show as a picture" mark. Either way
// it's the same emoji.
const bare = (emoji: string) => emoji.replaceAll("️", "");

const NAMES = new Map(
  EMOJI.flatMap((group) =>
    group.items.map(([emoji, name]) => [bare(emoji), name]),
  ),
);

// What to call an emoji out loud. One from outside the set is still an
// emoji, if nothing more.
export const emojiName = (emoji: string) => NAMES.get(bare(emoji)) ?? "emoji";
