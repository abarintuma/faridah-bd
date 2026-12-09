export interface LanternContent {
  title: string
  message: string
}

export interface MemoryContent {
  src?: string
  alt: string
  caption: string
  orientation: 'portrait' | 'landscape'
}

export interface WishContent {
  title: string
  message: string
}

export const birthdayContent: {
  recipientName: string
  senderName: string
  greeting: string
  lanterns: LanternContent[]
  memories: MemoryContent[]
  personalLetter: string
  wishes: WishContent[]
} = {
  recipientName: 'Faridah',
  senderName: 'Hamza',
  greeting: 'Happy Birthday, Faridah!',
  lanterns: [
    {
      title: 'Kindness',
      message: 'Your kindness has a way of making hard days feel a little lighter. I am grateful for it, and for you.',
    },
    {
      title: 'Strength',
      message: 'Thank you for showing up, listening, and reminding me that good friends make life easier to face.',
    },
    {
      title: 'Laughter',
      message: 'From shared jokes to the ordinary moments that become favorite memories, I treasure our friendship.',
    },
    {
      title: 'Always',
      message: 'Life gets busy, but your friendship remains one of the things I am most thankful for.',
    },
  ],
  memories: [
    {
      src: '/photos/faridah/memory-by-the-water.jpeg',
      alt: 'Faridah and Hamza smiling together',
      caption: 'One of my favorite moments with you',
      orientation: 'portrait',
    },
    {
      src: '/photos/faridah/faridah-portrait-blue.jpeg',
      alt: 'Faridah smiling in a blue headscarf',
      caption: 'That smile I could pick out anywhere',
      orientation: 'portrait',
    },
    {
      src: '/photos/faridah/faridah-portrait-sunlight.jpeg',
      alt: 'Faridah smiling in the sunshine',
      caption: 'A favorite photo of my friend',
      orientation: 'portrait',
    },
    {
      src: '/photos/faridah/memory-together-sepia.jpeg',
      alt: 'Faridah and Hamza in a sepia photograph',
      caption: 'A memory I will always keep',
      orientation: 'portrait',
    },
  ],
  personalLetter: `Happy birthday, Faridah! 🎂

I’m so grateful to have you as my friend. You have been there for me in hard moments—listening when I had no words, checking in when I went quiet, and reminding me I didn’t have to figure everything out alone. I hope you know how much that has meant to me.

I still smile thinking about our secondary-school days: sharing food, secrets, laughter in class, and even punishments, while dreaming about what was ahead. Now work and busy schedules can pull us in different directions, but I’m thankful our friendship has stayed part of my life.

Thank you for being thoughtful, for remembering the little things, and for celebrating my good days as well as standing by me through the difficult ones. I’m proud of the person you are and grateful for all the memories we’ve made.

I pray Allah protects you, grants you good health, peace of heart, and success in the things you work toward. May He fill this new year of your life with ease, joyful surprises, good people, and doors opening at the right time. May the kindness you give so freely return to you in beautiful ways.

Happy birthday, Faridah. I hope today reminds you how appreciated you are—not just today, but all year long. Thank you for being such a wonderful friend. Here’s to many more laughs and memories.

With friendship and duas,
Hamza`,
  wishes: [
    { title: 'Protection', message: 'May Allah protect you, keep you in good company, and grant you peace wherever you go.' },
    { title: 'Good health', message: 'May you be blessed with strength, wellbeing, and many years filled with goodness.' },
    { title: 'Success', message: 'May your hard work open the right doors and bring you closer to the future you hope for.' },
    { title: 'Happiness', message: 'May your days hold laughter, calm, and the same kindness you share with those around you.' },
    { title: 'Friendship', message: 'May our friendship keep growing through every busy season, new chapter, and memory still to come.' },
  ],
}
