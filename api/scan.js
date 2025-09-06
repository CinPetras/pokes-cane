// Vercel serverless function to scan an uploaded image using OpenAI Vision
// Save your secret key in Vercel as process.env.OPENAI_API_KEY
// Optionally: process.env.POKEMONTCG_API_KEY for fetching price/images after identification (not used here).

const fetch = (...args) => import('node-fetch').then(({default: f}) => f(...args));

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).send('Only POST allowed');
    return;
  }
  try {
    const { image } = req.body || {};
    if (!image) {
      res.status(400).json({ error: 'No image provided' });
      return;
    }

    const OPENAI_KEY = process.env.OPENAI_API_KEY;
    if (!OPENAI_KEY) {
      res.status(500).json({ error: 'Server missing OPENAI_API_KEY env variable' });
      return;
    }

    // Build a multimodal request for the Responses API.
    // We include the image as a data URL in the input array.
    // The model is asked to respond with a compact JSON containing name, set, number.
    const payload = {
      model: "gpt-4o-mini",
      input: [
        { role: "user", content: [{ type: "input_text", text: "You are given a single photo of a Pokémon trading card. Return ONLY a JSON object with the keys: name, set, number. If any field is unknown, return an empty string for that field. Do NOT add any extra commentary or explanation." }] },
        { role: "user", content: [{ type: "input_image", image_url: image }] }
      ],
      // limit tokens to keep response small
      max_output_tokens: 500
    };

    const r = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!r.ok) {
      const text = await r.text();
      console.error('OpenAI API error', r.status, text);
      res.status(502).json({ error: 'OpenAI API error', detail: text });
      return;
    }

    const data = await r.json();
    // The Responses API returns choice-like items in data.output; try to locate the JSON
    let text = '';
    if (Array.isArray(data.output) && data.output.length > 0) {
      // find the first text output
      for (const out of data.output) {
        if (out.type === 'message' && out.content) {
          for (const c of out.content) {
            if (c.type === 'output_text' && c.text) {
              text += c.text + '\\n';
            }
          }
        }
        if (out.type === 'output_text' && out.text) {
          text += out.text + '\\n';
        }
      }
    }
    // fallback: some responses include 'response' or 'text' at top-level
    if (!text && data?.response?.output_text) {
      text = data.response.output_text;
    }

    // Try to extract JSON from text
    let parsed = null;
    try {
      const m = text.match(/{[\\s\\S]*}/);
      if (m) parsed = JSON.parse(m[0]);
    } catch (e) {
      console.warn('JSON parse failed', e);
    }

    // If parsing failed, send raw text back for debugging
    if (!parsed) {
      res.status(200).json({ raw: text });
      return;
    }

    // Ensure keys exist
    parsed.name = parsed.name || '';
    parsed.set = parsed.set || '';
    parsed.number = parsed.number || '';
    res.status(200).json(parsed);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error', detail: String(err) });
  }
};
