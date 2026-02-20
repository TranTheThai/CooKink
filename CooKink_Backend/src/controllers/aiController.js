const { generateCookingHelp } = require('../services/aiClient');

const assist = async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) return res.status(400).json({ message: 'Missing prompt' });
  const reply = await generateCookingHelp(prompt);
  res.status(200).json({ reply });
};

module.exports = { assist };
