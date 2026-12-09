export interface LanternContent {
  title: string;
  message: string;
}

export interface MemoryContent {
  src?: string;
  alt: string;
  caption: string;
  orientation: "portrait" | "landscape";
}

export interface WishContent {
  title: string;
  message: string;
}

export const birthdayContent: {
  recipientName: string;
  senderName: string;
  greeting: string;
  lanterns: LanternContent[];
  memories: MemoryContent[];
  personalLetter: string;
  wishes: WishContent[];
} = {
  recipientName: "Faridah",
  senderName: "Hamza",
  greeting: "Happy Birthday, Faridah!",
  lanterns: [
    {
      title: "Kindness",
      message:
        "You make kindness feel effortless. In the smallest things you do, you remind me how beautiful a heart can be.",
    },
    {
      title: "Strength",
      message:
        "I see how much you carry, and how you keep going. I hope this year is softer with you. You deserve that softness.",
    },
    {
      title: "Laughter",
      message:
        "Your laugh is one of my favorite sounds. Even the most ordinary day becomes a memory when you are in it.",
    },
    {
      title: "Always",
      message:
        "In the busy days and the quiet ones, you are someone I keep choosing to care for. I hope you always feel how much you matter to me.",
    },
  ],
  memories: [
    {
      src: "/photos/faridah/memory-by-the-water.jpeg",
      alt: "Faridah and Hamza smiling together",
      caption: "My favorite place: beside you",
      orientation: "portrait",
    },
    {
      src: "/photos/faridah/faridah-portrait-blue.jpeg",
      alt: "Faridah smiling in a blue headscarf",
      caption: "That smile I could pick out anywhere",
      orientation: "portrait",
    },
    {
      src: "/photos/faridah/faridah-portrait-sunlight.jpeg",
      alt: "Faridah smiling in the sunshine",
      caption: "You, making an ordinary day beautiful",
      orientation: "portrait",
    },
    {
      src: "/photos/faridah/memory-together-sepia.jpeg",
      alt: "Faridah and Hamza in a sepia photograph",
      caption: "A memory I will always keep",
      orientation: "portrait",
    },
  ],
  personalLetter: `My dearest Faridah,

Happy birthday to my favorite person. If this little world could hold everything I feel, it would need a much bigger sky.

You have a way of making life feel warmer. Your laugh, the way you notice the little things, the way you check on me when I go quiet — I keep all of it close. You have sat with me through difficult moments, listened when I could not find my words, and made me feel less alone. I hope you know how much that means to me.

I still smile at our secondary-school days: sharing food, secrets, laughter, and dreams that felt so far away. So much has changed around us. But I still look at you and feel grateful that life let our paths meet.

Today, I want you to feel celebrated without having to do anything to deserve it. Just be you. You are already more than enough. I love your warmth, your courage, and the light you bring into the lives around you.

I pray Allah protects you, gives you peace of heart and good health, and opens beautiful doors for you. May your work bear fruit. May the things you worry about become easier. May you find gentleness in the days ahead, and people who care for you as thoughtfully as you care for them.

If I could give you one thing this year, it would be the chance to see yourself through my eyes: so deeply appreciated, so easy to care about, and so beautiful in the ways that last.

Here is to more laughter, more little memories, and more reasons to be glad we found each other. You are in my thoughts, in my heart, and in my duas.

Happy birthday, Faridah. I am so glad there is you.

With all my love and duas,
Hamza`,
  wishes: [
    {
      title: "Protection",
      message:
        "May Allah protect you, keep you in good company, and grant you peace wherever you go.",
    },
    {
      title: "Good health",
      message:
        "May you be blessed with strength, wellbeing, and many years filled with goodness.",
    },
    {
      title: "Success",
      message:
        "May your hard work open the right doors and bring you closer to the future you hope for.",
    },
    {
      title: "Happiness",
      message:
        "May your days hold laughter, calm, and the same kindness you share with those around you.",
    },
    {
      title: "Love & care",
      message:
        "May you always be surrounded by patient, thoughtful love. May your heart feel safe, understood, and deeply cared for.",
    },
  ],
};
