const fs = require('fs');
const path = require('path');
const https = require('https');

const API_KEY = process.env.OPENAI_API_KEY;
const OUTPUT_DIR = path.join(__dirname, '..', 'public', 'avatars');

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

const prompts = [
  { name: 'wolf_2.png', text: 'A mobile game icon of a cute, fluffy baby wolf pup with enormous amber eyes and floppy oversized ears, tilting its head curiously. Soft fluffy fur with tiny paws. Warm sunlight. 3D cartoon style. Premium mobile game UI icon aesthetic. Pastel warm-grey background. Rounded square composition. No text.' },
  { name: 'wolf_3.png', text: 'A mobile game icon of a lean teenage wolf standing alert and fierce, silver-grey fur with a fiery orange streak on its chest, ears pinned forward ready to pounce. Dynamic lighting. 3D cartoon style. Premium mobile game UI icon aesthetic. Pastel warm amber background. Rounded square composition. No text.' },
  { name: 'wolf_4.png', text: 'A mobile game icon of a powerful adult wolf with flowing dark-grey fur and glowing amber eyes, wearing a simple leather battle harness with a glowing blue rune-stone. Imposing and noble. 3D cartoon style. Premium mobile game UI icon aesthetic. Stormy dark-blue gradient background. Rounded square composition. No text.' },
  { name: 'wolf_5.png', text: 'A mobile game icon of an enormous mythical wolf towering majestically, pure white fur with electric-blue lightning crackling across its body, massive glowing blue eyes. Epic scale. 3D cartoon style, cinematic. Premium mobile game UI icon aesthetic. Dramatic storm-cloud background with lightning. Rounded square composition. No text.' },

  { name: 'dragon_1.png', text: 'A mobile game icon of a small glowing golden-orange magical pearl resting on a large lily pad in a serene pond. Peaceful warm glow radiating from the pearl. 3D cartoon style. Premium mobile game UI icon aesthetic. Pastel teal/aqua background. Rounded square composition. No text.' },
  { name: 'dragon_2.png', text: 'A mobile game icon of an adorable tiny koi fish with shimmering orange-white scales and big sparkly eyes, swimming happily in a crystal-clear pond surrounded by lotus flowers. 3D cartoon style. Premium mobile game UI icon aesthetic. Pastel aquamarine background. Rounded square composition. No text.' },
  { name: 'dragon_3.png', text: 'A mobile game icon of a graceful mid-sized koi fish with elaborate flowing fins in orange-red-gold patterns, leaping powerfully through a waterfall. Dynamic water splashes. 3D cartoon style. Premium mobile game UI icon aesthetic. Pastel azure blue background. Rounded square composition. No text.' },
  { name: 'dragon_4.png', text: 'A mobile game icon of a majestic long sea serpent with teal and jade-green scales, curling its body elegantly above storm-blue ocean waves. Glowing emerald fins. 3D cartoon style. Premium mobile game UI icon aesthetic. Deep ocean-blue background. Rounded square composition. No text.' },
  { name: 'dragon_5.png', text: 'A mobile game icon of an enormous divine Eastern celestial dragon with glowing gold and white scales, surrounded by clouds and golden light. Majestic and serene. 3D cartoon style, cinematic. Premium mobile game UI icon aesthetic. Heavenly sky-gold gradient background. Rounded square composition. No text.' },

  { name: 'phoenix_1.png', text: 'A mobile game icon of a small cracked obsidian egg glowing intense orange-red from within, resting on smoldering coals. 3D cartoon style. Premium mobile game UI icon aesthetic. Pastel fiery amber background. Rounded square composition. No text.' },
  { name: 'phoenix_2.png', text: 'A mobile game icon of an absurdly cute tiny phoenix chick covered in bright orange-yellow down feathers, with chubby wings and a tuft of flame on its head. Big curious eyes. 3D cartoon style. Premium mobile game UI icon aesthetic. Pastel warm orange background. Rounded square composition. No text.' },
  { name: 'phoenix_3.png', text: 'A mobile game icon of a young phoenix the size of an eagle, brilliant orange-red-gold plumage, wings partially spread showing streaks of blue flame. Confident. 3D cartoon style. Premium mobile game UI icon aesthetic. Warm sunset-orange gradient background. Rounded square composition. No text.' },
  { name: 'phoenix_4.png', text: 'A mobile game icon of a stunning full-grown phoenix with enormous fiery wings spread wide, crimson and gold feathers tipped with blue-white flames. Radiant intense glow. 3D cartoon style. Premium mobile game UI icon aesthetic. Deep fiery red-purple background. Rounded square composition. No text.' },
  { name: 'phoenix_5.png', text: 'A mobile game icon of a colossal legendary phoenix made entirely of pure white-golden solar fire, wings spanning wide, eyes blazing like miniature suns. Hero-pose. 3D cartoon style, cinematic. Premium mobile game UI icon aesthetic. Brilliant golden-white sunburst background. Rounded square composition. No text.' }
];

async function generateImage(prompt) {
  const requestOptions = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`
    },
    body: JSON.stringify({
      model: "dall-e-3",
      prompt: prompt,
      n: 1,
      size: "1024x1024",
      response_format: "url"
    })
  };

  try {
    const response = await fetch('https://api.openai.com/v1/images/generations', requestOptions);
    const data = await response.json();
    if (data.error) {
      console.error("API Error:", data.error.message);
      return null;
    }
    return data.data[0].url;
  } catch (error) {
    console.error("Fetch Error:", error);
    return null;
  }
}

async function downloadImage(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (response) => {
      response.pipe(file);
      file.on('finish', () => {
        file.close(resolve);
      });
    }).on('error', (err) => {
      fs.unlink(dest, () => reject(err));
    });
  });
}

async function main() {
  for (let i = 0; i < prompts.length; i++) {
    const { name, text } = prompts[i];
    const imagePath = path.join(OUTPUT_DIR, name);

    if (fs.existsSync(imagePath)) {
      console.log(`Skipping ${name}, already exists.`);
      continue;
    }

    console.log(`Generating ${name}...`);
    const imageUrl = await generateImage(text);
    if (imageUrl) {
      console.log(`Downloading ${name}...`);
      await downloadImage(imageUrl, imagePath);
      console.log(`Saved ${name}!`);
    }

    // Slight pause to avoid hitting rate limits too hard
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  console.log("All done!");
}

main();
