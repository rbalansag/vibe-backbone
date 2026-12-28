import { PLATFORMS, STACKS, DESIGN, ARCHITECTURES } from '../templates/layouts.js';

function has(text, words) {
  return words.some((w) => text.includes(w));
}

export function recommendSetup(description) {
  const text = String(description || '').toLowerCase();

  let platform = 'web';
  let stack = 'nextjs';
  let arch = 'feature-based';
  let design = 'tailwind-shadcn';
  let reason = 'A web app is the fastest way to reach most users.';

  if (has(text, ['mobile app', 'ios and android', 'iphone and android', 'android and ios', 'phone app', 'react native', 'expo'])) {
    platform = 'mobile';
    stack = 'expo';
    arch = 'feature-based';
    design = 'react-native-paper';
    reason = 'One mobile app can work on both iPhone and Android.';
  } else if (has(text, ['ios', 'iphone', 'ipad', 'swift'])) {
    platform = 'native';
    stack = 'swiftui';
    arch = 'layered';
    design = 'apple-hig';
    reason = 'This is an Apple-only app, so SwiftUI fits best.';
  } else if (has(text, ['android', 'kotlin'])) {
    platform = 'native';
    stack = 'kotlin-compose';
    arch = 'layered';
    design = 'material3';
    reason = 'This is an Android app, so Kotlin + Compose fits best.';
  } else if (has(text, ['game', '3d', 'unity', 'godot', 'webgl', 'three.js', 'pygame', 'pixel game', 'rpg'])) {
    platform = 'game';
    if (has(text, ['webgl', 'three', 'browser game'])) {
      stack = 'webgpu-three';
      arch = 'layered';
      design = 'engine-ui';
      reason = 'A browser 3D game fits WebGPU/Three.js.';
    } else if (has(text, ['godot'])) {
      stack = 'godot';
      arch = 'layered';
      design = 'engine-ui';
      reason = 'Godot is a good fit for this game.';
    } else if (has(text, ['python', 'pygame', 'pixel', 'rpg', '2d'])) {
      stack = 'pygame';
      arch = 'layered';
      design = 'engine-ui';
      reason = 'Python + Pygame-CE is a quick way to build a 2D/pixel RPG MVP.';
    } else {
      stack = 'unity';
      arch = 'layered';
      design = 'engine-ui';
      reason = 'Unity is a common choice for a full game project.';
    }
  } else if (has(text, ['api', 'backend', 'server', 'database', 'microservice', 'rest'])) {
    platform = 'backend';
    arch = 'layered';
    design = 'swagger-openapi';
    if (has(text, ['python', 'fastapi', 'ai', 'ml', 'data', 'chatbot', 'llm'])) {
      stack = 'fastapi';
      reason = 'A Python backend is a good fit for APIs, data, or AI work.';
    } else if (has(text, ['go', 'golang', 'fast service', 'high performance'])) {
      stack = 'go';
      reason = 'Go is a good fit for a fast, simple backend service.';
    } else if (has(text, ['rust'])) {
      stack = 'rust-axum';
      reason = 'Rust is a good fit when you want a fast, safe backend.';
    } else if (has(text, ['node', 'nodejs', 'javascript', 'typescript', 'express'])) {
      stack = 'node-api';
      reason = 'A Node.js API is a good fit when you want a simple JavaScript/TypeScript backend.';
    } else {
      stack = 'fastapi';
      reason = 'A simple backend API is the safest starting point.';
    }
  } else if (has(text, ['chat app', 'booking', 'appointment', 'marketplace', 'online store', 'shop', 'store', 'ecommerce', 'e-commerce'])) {
    platform = 'web';
    stack = 'nextjs';
    arch = 'feature-based';
    design = 'tailwind-shadcn';
    reason = 'A web app is a good starting point so people can use it right away in a browser.';
  } else if (has(text, ['simple website', 'simple landing page', 'one page website', 'static website', 'static site'])) {
    platform = 'web';
    stack = 'static-site';
    arch = 'flat';
    design = 'none';
    reason = 'A simple static website is the fastest option. No app build needed.';
  } else if (has(text, ['dashboard', 'admin', 'portal', 'saas', 'website', 'web app', 'landing page', 'blog', 'portfolio', 'personal site', 'crm', 'internal tool', 'finance app', 'budget app'])) {
    platform = 'web';
    stack = 'nextjs';
    arch = has(text, ['simple', 'landing page']) ? 'flat' : 'feature-based';
    design = 'tailwind-shadcn';
    reason = 'A web app with Next.js is a good default for most products. People can use it in a browser without installing anything.';
  } else if (has(text, ['data pipeline', 'etl', 'scraper', 'automation bot', 'python script', 'automation script'])) {
    platform = 'backend';
    stack = 'python-script';
    arch = 'layered';
    design = 'none';
    reason = 'A simple Python script is a good fit for automation or data work.';
  } else if (has(text, ['node script', 'typescript script', 'javascript script', 'node worker', 'background worker'])) {
    platform = 'backend';
    stack = 'node-script';
    arch = 'layered';
    design = 'none';
    reason = 'A simple Node.js script is a good fit for automation or background work.';
  } else if (has(text, ['cli tool', 'command line', 'terminal tool', 'script'])) {
    platform = 'backend';
    stack = 'go';
    arch = 'layered';
    design = 'none';
    reason = 'A small Go command-line tool is simple to build and share.';
  } else if (has(text, ['desktop', 'windows app', 'mac app'])) {
    platform = 'web';
    stack = 'nextjs';
    arch = 'feature-based';
    design = 'tailwind-shadcn';
    reason = 'A web app is the simplest starting point unless you need a native desktop app.';
  }

  // Guard against invalid combos
  if (!PLATFORMS[platform]?.stacks.includes(stack)) stack = PLATFORMS[platform].stacks[0];
  if (!ARCHITECTURES[arch]) arch = 'layered';
  if (!DESIGN[platform].find((d) => d.value === design)) design = DESIGN[platform][0].value;
  if (!STACKS[stack]) stack = PLATFORMS[platform].stacks[0];

  return { platform, stack, arch, design, reason };
}
