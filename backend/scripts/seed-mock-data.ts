import bcrypt from "bcryptjs";
import { config } from "dotenv";
import { createHash } from "node:crypto";
import mongoose, { Types } from "mongoose";
import { Comment } from "../src/modules/ideas/comment.model.js";
import { Idea, type IdeaCategory } from "../src/modules/ideas/idea.model.js";
import { User } from "../src/modules/users/user.model.js";

config({ quiet: true });

const mockPassword = "MockPass123!";
const users = [
  {
    key: "alex-morgan",
    username: "alexmorgan",
    email: "alex.morgan@example.test",
    fullName: "Alex Morgan",
    bio: "Community builder interested in welcoming local events.",
  },
  {
    key: "jamie-chen",
    username: "jamiechen",
    email: "jamie.chen@example.test",
    fullName: "Jamie Chen",
    bio: "Designer who enjoys making technology more accessible.",
  },
  {
    key: "sam-patel",
    username: "sampatel",
    email: "sam.patel@example.test",
    fullName: "Sam Patel",
    bio: "Curious maker and lifelong learner.",
  },
  {
    key: "taylor-reed",
    username: "taylorreed",
    email: "taylor.reed@example.test",
    fullName: "Taylor Reed",
    bio: "Passionate about connecting neighbors and sharing skills.",
  },
] as const;

const ideas: {
  key: string;
  author: (typeof users)[number]["key"];
  title: string;
  description: string;
  category: IdeaCategory;
}[] = [
  {
    key: "community-garden",
    author: "alex-morgan",
    title: "Start a shared neighborhood garden",
    description:
      "Create a shared garden where neighbors can grow seasonal produce, learn from one another, and spend more time outdoors.",
    category: "Community",
  },
  {
    key: "monthly-swap",
    author: "alex-morgan",
    title: "Host a monthly skills and book swap",
    description:
      "Bring residents together once a month to exchange books, practical skills, and recommendations in a relaxed setting.",
    category: "Events",
  },
  {
    key: "design-workshop",
    author: "jamie-chen",
    title: "Run an inclusive design workshop",
    description:
      "Offer a beginner-friendly workshop on designing clear, accessible posters and digital information for community groups.",
    category: "Workshops",
  },
  {
    key: "repair-cafe",
    author: "jamie-chen",
    title: "Organize a weekend repair cafe",
    description:
      "Invite volunteer fixers to help people repair small household items and learn useful maintenance skills together.",
    category: "Community",
  },
  {
    key: "public-wifi-map",
    author: "sam-patel",
    title: "Build a map of public Wi-Fi spots",
    description:
      "Create a simple community-maintained map of places offering reliable public Wi-Fi, seating, and accessible entrances.",
    category: "Technology",
  },
  {
    key: "coding-club",
    author: "sam-patel",
    title: "Launch a casual coding club",
    description:
      "Set up a weekly drop-in where beginners can work on small coding projects and get help from volunteer mentors.",
    category: "Workshops",
  },
  {
    key: "walking-group",
    author: "taylor-reed",
    title: "Create a weekly neighborhood walking group",
    description:
      "Plan relaxed weekly walks with a few route options so residents can get outside and meet people at their own pace.",
    category: "Events",
  },
  {
    key: "community-ideas-board",
    author: "taylor-reed",
    title: "Set up a community ideas noticeboard",
    description:
      "Provide a welcoming place, online and in person, where neighbors can share suggestions and find collaborators.",
    category: "Other",
  },
];

const comments = [
  {
    key: "garden-first-comment",
    idea: "community-garden",
    author: "jamie-chen",
    content: "I would be happy to help with the first planting day.",
  },
  {
    key: "garden-second-comment",
    idea: "community-garden",
    author: "taylor-reed",
    content: "A shared tool shelf could make it easier for everyone to join.",
  },
  {
    key: "design-workshop-comment",
    idea: "design-workshop",
    author: "alex-morgan",
    content: "This would be useful for several local volunteer groups.",
  },
  {
    key: "wifi-map-comment",
    idea: "public-wifi-map",
    author: "taylor-reed",
    content: "Including opening hours would make the map even more helpful.",
  },
  {
    key: "coding-club-comment",
    idea: "coding-club",
    author: "jamie-chen",
    content: "A bring-your-own-project format sounds very approachable.",
  },
  {
    key: "walking-group-comment",
    idea: "walking-group",
    author: "sam-patel",
    content: "It would be great to include an accessible route each week.",
  },
] as const;

function stableId(key: string): Types.ObjectId {
  return new Types.ObjectId(createHash("sha256").update(key).digest("hex").slice(0, 24));
}

async function seedMockData(): Promise<void> {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error("MONGODB_URI must be set in the backend environment.");
  }

  await mongoose.connect(mongoUri);
  const password = await bcrypt.hash(mockPassword, 12);
  const userIds = new Map<string, Types.ObjectId>();
  const ideaIds = new Map<string, Types.ObjectId>();

  for (const user of users) {
    const _id = stableId(`user:${user.key}`);
    await User.updateOne(
      { _id },
      {
        $setOnInsert: {
          _id,
          username: user.username,
          email: user.email,
          password,
          fullName: user.fullName,
          bio: user.bio,
          avatarUrl: "",
          role: "member",
        },
      },
      { upsert: true },
    );
    userIds.set(user.key, _id);
  }

  for (const idea of ideas) {
    const _id = stableId(`idea:${idea.key}`);
    const userId = userIds.get(idea.author);
    if (!userId) throw new Error(`Missing mock author for idea '${idea.key}'.`);

    await Idea.updateOne(
      { _id },
      {
        $setOnInsert: {
          _id,
          userId,
          title: idea.title,
          description: idea.description,
          category: idea.category,
          status: "approved",
          isFeatured: false,
          rejectionReason: "",
          publishedAt: new Date(),
        },
      },
      { upsert: true },
    );
    ideaIds.set(idea.key, _id);
  }

  for (const comment of comments) {
    const ideaId = ideaIds.get(comment.idea);
    const userId = userIds.get(comment.author);
    if (!ideaId || !userId) {
      throw new Error(`Missing mock reference for comment '${comment.key}'.`);
    }

    const _id = stableId(`comment:${comment.key}`);
    await Comment.updateOne(
      { _id },
      {
        $setOnInsert: {
          _id,
          ideaId,
          userId,
          content: comment.content,
        },
      },
      { upsert: true },
    );
  }

  console.log(
    `Ensured ${users.length} mock users, ${ideas.length} ideas, and ${comments.length} comments. Mock account password: ${mockPassword}`,
  );
}

try {
  await seedMockData();
} catch (error) {
  console.error("Failed to seed mock data:", error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
