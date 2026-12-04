export default {
  "*.ts": ["prettier --write", "eslint --fix"],
  "*.{js,cjs,mjs,json,html,scss,md,yml,yaml}": "prettier --write",
};
