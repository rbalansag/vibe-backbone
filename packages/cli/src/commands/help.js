export async function help() {
  console.log(`VibeBackbone — simple help

Easy commands:
  vb new my-app   Make a new project
  vb check        Check your project
  vb fix          Update guardrails
  vb up           Update VibeBackbone in this project
  vb map "..."    Find where code lives (for AI/agents)
  vb index        Build project lookup index
  vb skills sync  Install project skills
  vb dev          Run app + background watcher
  vb save         Save your work to GitHub
  vb stacks       See available stacks and options
  vb deploy       Show how to put your project online

What to do:
1. Make a new project:
   vb new my-app

2. Describe your idea in plain language when asked.
   VibeBackbone will recommend a setup.

3. Check your project:
   cd my-app
   vb check

4. Save your work to GitHub:
   vb save
`);
}
