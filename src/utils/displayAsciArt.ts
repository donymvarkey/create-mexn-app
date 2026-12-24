import chalk from 'chalk';
import gradient from 'gradient-string';
import { APP } from '../constants/index.js';

export const displayAsciiArt = () => {
  const coolGradient = gradient(['#00C9FF', '#92FE9D', '#00F2FE', '#4FACFE']);
  const innerWidth = 62;

  const titlePlain = `⚡ CREATE MEXN APP  v${APP.version}`;
  const subtitlePlain = 'MongoDB · Express · Node.js Scaffolding CLI';

  // Leading 3 spaces + visible content (emoji renders ~2 columns in most terminals)
  const titlePad = Math.max(0, innerWidth - 3 - (titlePlain.length + 1));
  const subtitlePad = Math.max(0, innerWidth - 3 - subtitlePlain.length);

  console.log(`\n  ┌${'─'.repeat(innerWidth)}┐`);
  console.log(`  │${' '.repeat(innerWidth)}│`);
  console.log(
    `  │   ${coolGradient('⚡ CREATE MEXN APP')}  ${chalk.dim(`v${APP.version}`)}${' '.repeat(titlePad)}│`,
  );
  console.log(`  │   ${chalk.dim(subtitlePlain)}${' '.repeat(subtitlePad)}│`);
  console.log(`  │${' '.repeat(innerWidth)}│`);
  console.log(`  └${'─'.repeat(innerWidth)}┘\n`);
};
