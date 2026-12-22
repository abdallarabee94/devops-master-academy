// app.json holds the settings. BASE_URL is the folder the site lives in, such as /devops-master-academy on GitHub Pages.
module.exports = ({ config }) => ({ ...config, experiments: { ...config.experiments, baseUrl: process.env.BASE_URL || '' } });
