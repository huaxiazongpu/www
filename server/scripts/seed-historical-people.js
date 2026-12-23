import mongoose from 'mongoose';
import { connectDB } from '../src/db/connect.js';
import { Person } from '../src/models/index.js';
import { splitPersonName } from '../src/utils/personName.js';

const people = [
  {
    id: 'p-s-hist-zhuge',
    name: '诸葛亮',
    alias: ['字孔明'],
    gender: 'male',
    birth_year: 181,
    death_year: 234,
    native_place: '琅琊阳都',
    spouse: '配黄氏',
    bio: '诸葛亮，字孔明，琅琊阳都人。三国蜀汉丞相，辅刘备、刘禅两朝。后世称其忠慎勤勉，出师表为人所熟知。',
    memoir: '臣本布衣，躬耕于南阳，苟全性命于乱世，不求闻达于诸侯。',
    media: [{ type: 'photo', src: '/uploads/诸葛/portrait.jpg', title: '诸葛亮画像', note: '历史人物示意画像' }],
  },
  {
    id: 'p-s-hist-libai',
    name: '李白',
    alias: ['字太白', '号青莲居士'],
    gender: 'male',
    birth_year: 701,
    death_year: 762,
    native_place: '绵州昌隆',
    bio: '李白，字太白，号青莲居士。唐代诗人，诗风豪放飘逸，与杜甫并称李杜。存诗近千首，名篇有《将进酒》《蜀道难》等。',
    memoir: '天生我材必有用，千金散尽还复来。',
    media: [{ type: 'photo', src: '/uploads/李/libai-portrait.jpg', title: '李白画像', note: '历史人物示意画像' }],
  },
  {
    id: 'p-s-hist-sushi',
    name: '苏轼',
    alias: ['字子瞻', '号东坡居士'],
    gender: 'male',
    birth_year: 1037,
    death_year: 1101,
    native_place: '眉州眉山',
    spouse: '配王氏',
    bio: '苏轼，字子瞻，号东坡居士，眉州眉山人。北宋文学家、书画家，唐宋八大家之一。诗文、词、书法皆有高名。',
    memoir: '竹杖芒鞋轻胜马，谁怕？一蓑烟雨任平生。',
    media: [{ type: 'photo', src: '/uploads/苏/portrait.jpg', title: '苏轼画像', note: '历史人物示意画像' }],
  },
  {
    id: 'p-s-hist-simaqian',
    name: '司马迁',
    alias: ['字子长'],
    gender: 'male',
    birth_year: -145,
    death_year: -86,
    native_place: '左冯翊夏阳',
    bio: '司马迁，字子长，左冯翊夏阳人。西汉史学家，继父职为太史令，撰《史记》，开创纪传体通史。',
    memoir: '究天人之际，通古今之变，成一家之言。',
    media: [{ type: 'photo', src: '/uploads/司马/portrait.jpg', title: '司马迁画像', note: '历史人物示意画像' }],
  },
];

async function main() {
  await connectDB();
  for (const item of people) {
    await Person.updateOne(
      { id: item.id },
      {
        $set: {
          ...item,
          ...splitPersonName(item.name),
          genealogy_id: '',
          kind: 'ancestor',
          visibility: 'public',
          status: 'published',
          version: 1,
        },
      },
      { upsert: true }
    );
    console.log('updated', item.id, item.name);
  }
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
