export async function help() {
  console.log(`VibeBackbone — simple help

What to do:
1. Make a new project:
   npx @rbalansag/vibe-backbone-cli init my-app

2. Describe your idea in plain language when asked.
   VibeBackbone will recommend a setup.

3. Check your project:
   cd my-app
   npx @rbalansag/vibe-backbone-cli doctor

4. Save your work to GitHub:
   npx @rbalansag/vibe-backbone-cli save

Other commands:
  npx @rbalansag/vibe-backbone-cli stacks        See available stacks and options
  npx @rbalansag/vibe-backbone-cli status        Same as doctor
  npx @rbalansag/vibe-backbone-cli check         Check guardrail files
  npx @rbalansag/vibe-backbone-cli sync          Fix guardrail files
  npx @rbalansag/vibe-backbone-cli deploy        Show how to put your project online
  npx @rbalansag/vibe-backbone-cli release-note  Create a version note
`);
}
