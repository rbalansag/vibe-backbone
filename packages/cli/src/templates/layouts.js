// Stack layouts used by `vibe-backbone init`. Each stack declares its source root, extra
// directories, starter files, and an env validator in the stack's own language.
// Avoid "${" in file contents: they are plain JS template literals.

export const PLATFORMS = {
  web: { label: 'Web (Full-Stack)', stacks: ['nextjs', 'nuxt', 'static-site'] },
  mobile: { label: 'Mobile Cross-Platform', stacks: ['flutter', 'expo'] },
  native: { label: 'Native Mobile (iOS / Android)', stacks: ['swiftui', 'compose'] },
  backend: { label: 'Backend API / Microservices', stacks: ['go', 'fastapi', 'rust-axum', 'node-api', 'python-script', 'node-script'] },
  game: { label: 'Game Development', stacks: ['unity', 'godot', 'webgpu', 'pygame'] },
  systems: { label: 'Advanced Systems (build-your-own-x)', stacks: ['c-cli', 'cpp-cmake', 'rust-cli', 'verilog', 'os-barebones'] },
};

export const ARCHITECTURES = {
  layered: {
    label: 'Layered / Clean (presentation → application → domain ← infrastructure)',
    dirs: ['presentation', 'application', 'domain', 'infrastructure'],
  },
  flat: {
    label: 'Flat (simple structure, no extra layers)',
    dirs: [],
  },
  'feature-sliced': {
    label: 'Feature-sliced (app, features, entities, shared)',
    dirs: ['app', 'features', 'entities', 'shared'],
  },
  modular: {
    label: 'Modular monolith (modules/*, shared)',
    dirs: ['modules/example/api', 'modules/example/service', 'modules/example/repository', 'shared'],
  },
};

export const DESIGN = {
  web: [
    { value: 'tailwind-shadcn', label: 'Tailwind v4 + shadcn/ui' },
    { value: 'material3', label: 'Material 3 (MUI)' },
    { value: 'custom', label: 'Custom design tokens' },
    { value: 'none', label: 'None (simple site)' },
  ],
  mobile: [
    { value: 'material3', label: 'Material 3' },
    { value: 'cupertino', label: 'Cupertino / platform-adaptive' },
    { value: 'custom', label: 'Custom design tokens' },
  ],
  native: [
    { value: 'platform-native', label: 'Platform-native (Apple HIG / Material 3)' },
    { value: 'custom', label: 'Custom design tokens' },
  ],
  backend: [{ value: 'none', label: 'None (API only)' }],
  game: [
    { value: 'engine-ui', label: 'Engine UI toolkit' },
    { value: 'custom', label: 'Custom design tokens' },
  ],
  systems: [
    { value: 'none', label: 'None (systems/CLI)' },
  ],
};

export const DOMAINS = {
  saas: 'B2B SaaS',
  'e-commerce': 'E-Commerce',
  logistics: 'Logistics / Uber H3',
  gaming: 'Gaming',
  none: 'None',
};

const tsPackage = ({ name, deps = {}, devDeps = {}, scripts = {} }) =>
  JSON.stringify(
    {
      name,
      version: '0.1.0',
      private: true,
      type: 'module',
      scripts: { ...scripts, 'guardrails:sync': 'npx @rbalansag/vibe-backbone-cli sync', 'guardrails:check': 'npx @rbalansag/vibe-backbone-cli check --ci' },
      dependencies: { zod: '^4.6.7', ...deps },
      devDependencies: { ...devDeps },
    },
    null,
    2,
  ) + '\n';

const DB_ENV = 'DATABASE_URL=postgres://app:app@localhost:5432/app\n';

export const STACKS = {
  nextjs: {
    label: 'Next.js 15 (App Router)',
    lang: 'TypeScript',
    root: 'src',
    dirs: ['src/app', 'src/components', 'src/lib', 'public'],
    ts: true,
    envExample: 'NODE_ENV=development\n' + DB_ENV + 'NEXT_PUBLIC_APP_URL=http://localhost:3000\n',
    env: {
      path: 'src/env.ts',
      content: `import { z } from "zod";
function createEnvValidator<T extends z.ZodTypeAny>(schema: T, opts: { source?: Record<string, string | undefined>; exit?: boolean } = {}): z.infer<T> {
  const source = opts.source ?? process.env;
  const result = schema.safeParse(source);
  if (!result.success) {
    const missing = result.error.issues.map((i) => i.path.join(".")).join(", ");
    const msg = "Invalid environment: " + missing + ". Check .env";
    if (opts.exit === false) throw new Error(msg);
    console.error(msg);
    process.exit(1);
  }
  return result.data;
}

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().url(),
  NEXT_PUBLIC_APP_URL: z.string().url(),
});

/** Server-side config. Import \`env\` instead of reading process.env directly. */
export const env = createEnvValidator(schema);
`,
    },
    files: ({ name }) => ({
      'package.json': tsPackage({
        name,
        deps: { next: '^15.0.0', react: '^19.0.0', 'react-dom': '^19.0.0' },
        devDeps: { typescript: '^5.6.3', '@types/node': '^20.14.0', '@types/react': '^19.0.0' },
        scripts: { dev: 'next dev', build: 'next build', start: 'next start' },
      }),
      'tsconfig.json': JSON.stringify({
        compilerOptions: { target: 'ES2017', lib: ['dom', 'dom.iterable', 'esnext'], allowJs: false, skipLibCheck: true, strict: true, noEmit: true, esModuleInterop: true, module: 'esnext', moduleResolution: 'bundler', resolveJsonModule: true, isolatedModules: true, jsx: 'preserve', incremental: true, plugins: [{ name: 'next' }], paths: { '@/*': ['./src/*'] } },
        include: ['next-env.d.ts', '**/*.ts', '**/*.tsx', '.next/types/**/*.ts'],
        exclude: ['node_modules'],
      }, null, 2) + '\n',
      'next.config.ts': `import type { NextConfig } from "next";

const nextConfig: NextConfig = {};

export default nextConfig;
`,
      'src/app/layout.tsx': `export const metadata = { title: "${name}", description: "Built with VibeBackbone" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "sans-serif", margin: 0, padding: 24 }}>{children}</body>
    </html>
  );
}
`,
      'src/app/page.tsx': `export default function Home() {
  return (
    <main>
      <h1>${name}</h1>
      <p>Your project is ready. Start building.</p>
      <p><strong>Proof:</strong> ${name} is working.</p>
    </main>
  );
}
`,
      'README.md': `# ${name}

Starter web app built with Next.js and VibeBackbone.

## Run

\`\`\`bash
npm install
npm run dev
\`\`\`

## Proof it works

Open the app and you should see: "Proof: ${name} is working."
`,
    }),
  },

  nuxt: {
    label: 'Nuxt 3 (Vue)',
    lang: 'TypeScript',
    root: 'src',
    dirs: ['src/pages', 'src/components', 'src/composables', 'server/api', 'public'],
    ts: true,
    envExample: DB_ENV + 'NUXT_PUBLIC_APP_URL=http://localhost:3000\n',
    env: {
      path: 'server/utils/env.ts',
      content: `import { z } from "zod";
function createEnvValidator<T extends z.ZodTypeAny>(schema: T, opts: { source?: Record<string, string | undefined>; exit?: boolean } = {}): z.infer<T> {
  const source = opts.source ?? process.env;
  const result = schema.safeParse(source);
  if (!result.success) {
    const missing = result.error.issues.map((i) => i.path.join(".")).join(", ");
    const msg = "Invalid environment: " + missing + ". Check .env";
    if (opts.exit === false) throw new Error(msg);
    console.error(msg);
    process.exit(1);
  }
  return result.data;
}

const schema = z.object({
  DATABASE_URL: z.string().url(),
  NUXT_PUBLIC_APP_URL: z.string().url(),
});

/** Server-side config. Import \`env\` instead of reading process.env directly. */
export const env = createEnvValidator(schema);
`,
    },
    files: ({ name }) => ({
      'package.json': tsPackage({
        name,
        deps: { nuxt: '^3.13.0', vue: '^3.5.0' },
        devDeps: { typescript: '^5.6.3' },
        scripts: { dev: 'nuxt dev', build: 'nuxt build', preview: 'nuxt preview' },
      }),
      'nuxt.config.ts': `export default defineNuxtConfig({
  srcDir: "src/",
  compatibilityDate: "2024-11-01",
  typescript: { strict: true },
});
`,
      'src/app.vue': `<template>
  <NuxtPage />
</template>
`,
      'src/pages/index.vue': `<template>
  <main style="font-family: sans-serif; padding: 24px">
    <h1>${name}</h1>
    <p>Your project is ready. Start building.</p>
    <p><strong>Proof:</strong> ${name} is working.</p>
  </main>
</template>
`,
      'tsconfig.json': JSON.stringify({ extends: './.nuxt/tsconfig.json' }, null, 2) + '\n',
      'README.md': `# ${name}

Starter web app built with Nuxt and VibeBackbone.

## Run

\`\`\`bash
npm install
npm run dev
\`\`\`

## Proof it works

Open the app and you should see: "Proof: ${name} is working."
`,
    }),
  },

  'static-site': {
    label: 'Static Website (HTML/CSS/JS)',
    lang: 'HTML',
    root: 'public',
    dirs: ['public/assets'],
    ts: false,
    skipArch: true,
    envExample: 'APP_NAME=my-site\n',
    env: ({ name }) => ({
      path: 'public/app-config.js',
      content: `// Simple public config. Do not put secrets in frontend files.
window.APP_CONFIG = {
  APP_NAME: "${name}",
};
`,
    }),
    files: ({ name }) => ({
      'public/index.html': `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${name}</title>
    <link rel="stylesheet" href="./styles.css" />
  </head>
  <body>
    <main class="page">
      <p class="tag">VibeBackbone</p>
      <h1>${name}</h1>
      <p>Your project is ready. Start building.</p>
      <p id="proof" class="proof">Proof: page loaded.</p>
    </main>
    <script src="./app-config.js"></script>
    <script>
      const name = (window.APP_CONFIG && window.APP_CONFIG.APP_NAME) || "${name}";
      document.getElementById("proof").textContent = "Proof: " + name + " is working.";
    </script>
  </body>
</html>
`,
      'public/styles.css': `body { font-family: sans-serif; margin: 0; background: #f7f7f2; color: #1f2937; }
.page { max-width: 720px; margin: 64px auto; padding: 0 24px; }
.tag { font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: #6b7280; }
h1 { font-size: 40px; margin: 8px 0; }
.proof { margin-top: 24px; padding: 12px 14px; background: #dcfce7; border: 1px solid #86efac; border-radius: 8px; }
`,
      'README.md': `# ${name}

Starter static website built with VibeBackbone.

## Run

Open \`public/index.html\` in your browser, or use a simple local server:

\`\`\`bash
npx serve public
\`\`\`

## Proof it works

When the page loads, you should see: "Proof: ${name} is working."
`,
    }),
  },

  flutter: {
    label: 'Flutter (Dart)',
    lang: 'Dart',
    root: 'lib',
    dirs: ['test', 'assets'],
    envExample: 'API_URL=http://localhost:8080\n',
    env: {
      path: 'lib/core/env.dart',
      content: `/// Compile-time environment. Run with: flutter run --dart-define-from-file=env.json
class Env {
  static const apiUrl = String.fromEnvironment('API_URL');

  /// Call once at startup, before runApp().
  static void validate() {
    final missing = <String>[if (apiUrl.isEmpty) 'API_URL'];
    if (missing.isNotEmpty) {
      throw StateError('Invalid environment configuration. Missing: ' + missing.join(', '));
    }
  }
}
`,
    },
    files: ({ name }) => ({
      'pubspec.yaml': `name: ${name.replace(/-/g, '_')}
description: ${name}
publish_to: none
version: 0.1.0

environment:
  sdk: ">=3.4.0 <4.0.0"

dependencies:
  flutter:
    sdk: flutter

flutter:
  uses-material-design: true
`,
      'lib/main.dart': `import 'package:flutter/material.dart';
import 'core/env.dart';

void main() {
  Env.validate();
  runApp(const MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return const MaterialApp(
      home: Scaffold(
        body: Center(child: Text('Proof: ${name} is working.')),
      ),
    );
  }
}
`,
      'README.md': `# ${name}

Starter Flutter app built with VibeBackbone.

## Run

\`\`\`bash
flutter pub get
flutter run --dart-define-from-file=env.json
\`\`\`
`,
    }),
  },

  expo: {
    label: 'Expo (React Native)',
    lang: 'TypeScript',
    root: 'src',
    dirs: ['src/screens', 'src/components', 'assets'],
    ts: true,
    envExample: 'EXPO_PUBLIC_API_URL=http://localhost:8080\n',
    env: {
      path: 'src/env.ts',
      content: `import { z } from "zod";
function createEnvValidator<T extends z.ZodTypeAny>(schema: T, opts: { source?: Record<string, string | undefined>; exit?: boolean } = {}): z.infer<T> {
  const source = opts.source ?? process.env;
  const result = schema.safeParse(source);
  if (!result.success) {
    const missing = result.error.issues.map((i) => i.path.join(".")).join(", ");
    const msg = "Invalid environment: " + missing + ". Check .env";
    if (opts.exit === false) throw new Error(msg);
    console.error(msg);
    process.exit(1);
  }
  return result.data;
}

const schema = z.object({
  EXPO_PUBLIC_API_URL: z.string().url(),
});

// Expo inlines EXPO_PUBLIC_* only when referenced statically, so list them explicitly.
export const env = createEnvValidator(schema, {
  source: { EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL },
  exit: false, // throw instead of process.exit on device
});
`,
    },
    files: ({ name }) => ({
      'package.json': tsPackage({
        name,
        deps: { expo: '~52.0.0', react: '18.3.1', 'react-native': '0.76.0' },
        devDeps: { typescript: '^5.6.3', '@types/react': '~18.3.12' },
        scripts: { start: 'expo start', android: 'expo start --android', ios: 'expo start --ios' },
      }),
      'app.json': JSON.stringify({
        expo: { name, slug: name, version: '1.0.0', orientation: 'portrait', userInterfaceStyle: 'automatic', newArchEnabled: true }
      }, null, 2) + '\n',
      'tsconfig.json': JSON.stringify({ extends: 'expo/tsconfig.base', compilerOptions: { strict: true } }, null, 2) + '\n',
      'App.tsx': `import { SafeAreaView, Text, View } from "react-native";

export default function App() {
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={{ flex: 1, padding: 24, justifyContent: "center" }}>
        <Text style={{ fontSize: 28, fontWeight: "600" }}>${name}</Text>
        <Text style={{ marginTop: 8 }}>Your project is ready. Start building.</Text>
        <Text style={{ marginTop: 16, padding: 12, backgroundColor: "#dcfce7" }}>Proof: ${name} is working.</Text>
      </View>
    </SafeAreaView>
  );
}
`,
      'README.md': `# ${name}

Starter mobile app built with Expo and VibeBackbone.

## Run

\`\`\`bash
npm install
npm run start
\`\`\`
`,
    }),
  },

  swiftui: {
    label: 'SwiftUI (iOS)',
    lang: 'Swift',
    root: 'Sources/App',
    dirs: ['Tests'],
    envExample: 'API_URL=http://localhost:8080\n',
    env: {
      path: 'Sources/App/Core/Env.swift',
      content: `import Foundation

enum Env {
    /// Values come from Info.plist (fed by .xcconfig). Call Env.validate() at launch.
    static func value(_ key: String) -> String? {
        Bundle.main.object(forInfoDictionaryKey: key) as? String
    }

    static let apiURL = value("API_URL") ?? ""

    static func validate() {
        let required = ["API_URL"]
        let missing = required.filter { (value($0) ?? "").isEmpty }
        precondition(missing.isEmpty, "Invalid environment configuration. Missing: " + missing.joined(separator: ", "))
    }
}
`,
    },
    files: ({ name }) => ({
      'Sources/App/AppMain.swift': `import SwiftUI

@main
struct ${name.replace(/[^A-Za-z0-9]/g,'')}App: App {
    init() {
        Env.validate()
    }

    var body: some Scene {
        WindowGroup {
            VStack(spacing: 12) {
                Text("${name}")
                    .font(.title)
                Text("Proof: ${name} is working.")
                    .padding()
                    .background(Color.green.opacity(0.2))
            }
            .padding()
        }
    }
}
`,
      'README.md': `# ${name}

Starter SwiftUI app built with VibeBackbone.

## Run

1. Create an iOS App project in Xcode.
2. Add the files from \`Sources/App/\` to the app target.
3. Set \`API_URL\` in your app config (Info.plist / xcconfig).
4. Build and run.
`,
    }),
  },

  compose: {
    label: 'Jetpack Compose (Android)',
    lang: 'Kotlin',
    root: 'app/src/main/kotlin/app',
    dirs: ['app/src/test', 'app/src/androidTest'],
    envExample: 'API_URL=http://10.0.2.2:8080\n',
    env: {
      path: 'app/src/main/kotlin/app/core/Env.kt',
      content: `package app.core

// Backed by BuildConfig fields generated from gradle.properties / local.properties.
// Adjust the BuildConfig import to your applicationId.
object Env {
    val apiUrl: String get() = BuildConfig.API_URL

    fun validate() {
        val missing = listOf("API_URL" to apiUrl).filter { it.second.isBlank() }.map { it.first }
        check(missing.isEmpty()) { "Invalid environment configuration. Missing: " + missing.joinToString(", ") }
    }
}
`,
    },
    files: ({ name }) => ({
      'app/src/main/kotlin/app/MainActivity.kt': `package app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.material3.Text
import app.core.Env

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Env.validate()
        setContent {
            Text("Proof: ${name} is working.")
        }
    }
}
`,
      'README.md': `# ${name}

Starter Android (Jetpack Compose) app built with VibeBackbone.

## Run

1. Create an Android app project in Android Studio (Compose template).
2. Copy the files from \`app/src/main/kotlin/app/\` into your app module.
3. Set \`API_URL\` in your build config.
4. Build and run.
`,
    }),
  },

  go: {
    label: 'Go 1.22+ (net/http)',
    lang: 'Go',
    root: 'internal',
    dirs: ['cmd/server'],
    envExample: 'PORT=8080\n' + DB_ENV,
    env: {
      path: 'internal/config/env.go',
      content: `package config

import (
	"fmt"
	"os"
	"strings"
)

type Env struct {
	Port        string
	DatabaseURL string
}

// MustLoad reads and validates the environment once at boot and exits with a readable report on failure.
func MustLoad() Env {
	var missing []string
	get := func(key, fallback string) string {
		v := os.Getenv(key)
		if v == "" {
			if fallback != "" {
				return fallback
			}
			missing = append(missing, key)
		}
		return v
	}
	env := Env{Port: get("PORT", "8080"), DatabaseURL: get("DATABASE_URL", "")}
	if len(missing) > 0 {
		fmt.Fprintf(os.Stderr, "Invalid environment configuration. Missing: %s\\n", strings.Join(missing, ", "))
		os.Exit(1)
	}
	return env
}
`,
    },
    files: ({ name }) => ({
      'go.mod': `module ${name}\n\ngo 1.22\n`,
      'cmd/server/main.go': `package main

import (
	"log"
	"net/http"

	"${name}/internal/config"
)

func main() {
	cfg := config.MustLoad()

	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte("ok"))
	})
	mux.HandleFunc("GET /", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		_, _ = w.Write([]byte("Proof: ${name} is working."))
	})

	log.Printf("listening on :%s", cfg.Port)
	log.Fatal(http.ListenAndServe(":"+cfg.Port, mux))
}
`,
      'README.md': `# ${name}

Starter backend built with Go and VibeBackbone.

## Run

\`\`\`bash
go run ./cmd/server
\`\`\`
`,
    }),
  },

  'node-script': {
    label: 'Node.js Script (TypeScript)',
    lang: 'TypeScript',
    root: 'src',
    dirs: [],
    ts: true,
    envExample: 'APP_ENV=development\n',
    env: {
      path: 'src/env.ts',
      content: `import { z } from "zod";
function createEnvValidator<T extends z.ZodTypeAny>(schema: T, opts: { source?: Record<string, string | undefined>; exit?: boolean } = {}): z.infer<T> {
  const source = opts.source ?? process.env;
  const result = schema.safeParse(source);
  if (!result.success) {
    const missing = result.error.issues.map((i) => i.path.join(".")).join(", ");
    const msg = "Invalid environment: " + missing + ". Check .env";
    if (opts.exit === false) throw new Error(msg);
    console.error(msg);
    process.exit(1);
  }
  return result.data;
}

const schema = z.object({
  APP_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export const env = createEnvValidator(schema);
`,
    },
    files: ({ name }) => ({
      'package.json': tsPackage({
        name,
        deps: {},
        devDeps: { typescript: '^5.6.3', '@types/node': '^20.14.0', tsx: '^4.19.0' },
        scripts: { dev: 'tsx watch src/index.ts', build: 'tsc', start: 'node dist/index.js' },
      }),
      'tsconfig.json': JSON.stringify({
        compilerOptions: { target: 'ES2022', module: 'NodeNext', moduleResolution: 'NodeNext', outDir: 'dist', rootDir: 'src', strict: true, esModuleInterop: true, skipLibCheck: true },
        include: ['src']
      }, null, 2) + '\n',
      'src/index.ts': `import { env } from "./env.js";

async function main() {
  console.log("Proof: ${name} is working.", { env: env.APP_ENV });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
`,
      'README.md': `# ${name}

Starter Node.js script built with VibeBackbone.

## Run

\`\`\`bash
npm install
npm run dev
\`\`\`
`,
    }),
  },

  fastapi: {
    label: 'FastAPI (Python)',
    lang: 'Python',
    root: 'app',
    dirs: ['tests'],
    envExample: 'APP_ENV=development\n' + DB_ENV,
    env: {
      path: 'app/core/env.py',
      content: `from functools import lru_cache

from pydantic import ValidationError
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_env: str = "development"
    database_url: str
    cors_origins: list[str] = []


@lru_cache
def get_settings() -> Settings:
    """Validate the environment once. Exit with a readable report on failure."""
    try:
        return Settings()
    except ValidationError as e:
        names = ", ".join(str(err["loc"][0]).upper() for err in e.errors())
        raise SystemExit("Invalid environment configuration: " + names) from e
`,
    },
    files: ({ name }) => ({
      'requirements.txt': 'fastapi>=0.115\nuvicorn[standard]>=0.32\npydantic-settings>=2.6\n',
      'app/__init__.py': '',
      'app/core/__init__.py': '',
      'app/main.py': `from fastapi import FastAPI

from app.core.env import get_settings

settings = get_settings()
app = FastAPI(title="${name}")


@app.get("/healthz")
def healthz() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/")
def root() -> dict[str, object]:
    return {"ok": True, "message": "Proof: ${name} is working."}
`,
      'README.md': `# ${name}

Starter backend built with FastAPI and VibeBackbone.

## Run

\`\`\`bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
\`\`\`
`,
    }),
  },

  'node-api': {
    label: 'Node.js API (TypeScript)',
    lang: 'TypeScript',
    root: 'src',
    dirs: ['src/routes'],
    ts: true,
    envExample: 'PORT=3000\n' + DB_ENV,
    env: {
      path: 'src/env.ts',
      content: `import { z } from "zod";
function createEnvValidator<T extends z.ZodTypeAny>(schema: T, opts: { source?: Record<string, string | undefined>; exit?: boolean } = {}): z.infer<T> {
  const source = opts.source ?? process.env;
  const result = schema.safeParse(source);
  if (!result.success) {
    const missing = result.error.issues.map((i) => i.path.join(".")).join(", ");
    const msg = "Invalid environment: " + missing + ". Check .env";
    if (opts.exit === false) throw new Error(msg);
    console.error(msg);
    process.exit(1);
  }
  return result.data;
}

const schema = z.object({
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().url(),
});

export const env = createEnvValidator(schema);
`,
    },
    files: ({ name }) => ({
      'package.json': tsPackage({
        name,
        deps: {},
        devDeps: { typescript: '^5.6.3', '@types/node': '^20.14.0', tsx: '^4.19.0' },
        scripts: { dev: 'tsx watch src/index.ts', build: 'tsc', start: 'node dist/index.js' },
      }),
      'tsconfig.json': JSON.stringify({
        compilerOptions: { target: 'ES2022', module: 'NodeNext', moduleResolution: 'NodeNext', outDir: 'dist', rootDir: 'src', strict: true, esModuleInterop: true, skipLibCheck: true },
        include: ['src']
      }, null, 2) + '\n',
      'src/index.ts': `import http from "node:http";
import { env } from "./env.js";

const server = http.createServer((req, res) => {
  if (req.url === "/healthz") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ status: "ok" }));
    return;
  }
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify({ ok: true, message: "Proof: ${name} is working." }));
});

server.listen(env.PORT, () => {
  console.log(\`listening on :\${env.PORT}\`);
});
`,
      'README.md': `# ${name}

Starter Node.js API built with VibeBackbone.

## Run

\`\`\`bash
npm install
npm run dev
\`\`\`
`,
    }),
  },

  'python-script': {
    label: 'Python Script (Automation)',
    lang: 'Python',
    root: 'app',
    dirs: ['tests'],
    envExample: 'APP_ENV=development\n',
    env: {
      path: 'app/core/env.py',
      content: `from functools import lru_cache

from pydantic import ValidationError
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_env: str = "development"


@lru_cache
def get_settings() -> Settings:
    """Validate the environment once. Exit with a readable report on failure."""
    try:
        return Settings()
    except ValidationError as e:
        names = ", ".join(str(err["loc"][0]).upper() for err in e.errors())
        raise SystemExit("Invalid environment configuration: " + names) from e
`,
    },
    files: ({ name }) => ({
      'requirements.txt': 'pydantic-settings>=2.6\n',
      'app/__init__.py': '',
      'app/core/__init__.py': '',
      'app/main.py': `from app.core.env import get_settings

settings = get_settings()


def main() -> None:
    print("Proof: ${name} is working.")


if __name__ == "__main__":
    main()
`,
      'README.md': `# ${name}

Starter Python script built with VibeBackbone.

## Run

\`\`\`bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m app.main
\`\`\`
`,
    }),
  },

  'rust-axum': {
    label: 'Rust (Axum)',
    lang: 'Rust',
    root: 'src',
    dirs: ['tests'],
    envExample: 'PORT=8080\n' + DB_ENV,
    env: {
      path: 'src/env.rs',
      content: `use std::env;

pub struct Env {
    pub port: u16,
    pub database_url: String,
}

impl Env {
    /// Read and validate the environment once at boot; exit with a readable report on failure.
    pub fn load() -> Env {
        let mut missing: Vec<&str> = Vec::new();
        let mut require = |key: &'static str| {
            env::var(key).unwrap_or_else(|_| {
                missing.push(key);
                String::new()
            })
        };
        let database_url = require("DATABASE_URL");
        let port = env::var("PORT").ok().and_then(|p| p.parse().ok()).unwrap_or(8080);
        if !missing.is_empty() {
            eprintln!("Invalid environment configuration. Missing: {}", missing.join(", "));
            std::process::exit(1);
        }
        Env { port, database_url }
    }
}
`,
    },
    files: ({ name }) => ({
      'Cargo.toml': `[package]
name = "${name}"
version = "0.1.0"
edition = "2021"

[dependencies]
axum = "0.7"
tokio = { version = "1", features = ["full"] }
`,
      'src/main.rs': `mod env;

use axum::{routing::get, Router};

#[tokio::main]
async fn main() {
    let cfg = env::Env::load();
    let app = Router::new()
        .route("/healthz", get(|| async { "ok" }))
        .route("/", get(|| async { "Proof: ${name} is working." }));
    let listener = tokio::net::TcpListener::bind(("0.0.0.0", cfg.port)).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
`,
      'README.md': `# ${name}

Starter backend built with Rust (Axum) and VibeBackbone.

## Run

\`\`\`bash
cargo run
\`\`\`
`,
    }),
  },

  pygame: {
    label: 'Python Pixel RPG (Pygame-CE)',
    lang: 'Python',
    root: 'game',
    dirs: ['assets/sprites', 'assets/maps', 'assets/audio', 'saves', 'tests'],
    envExample: 'APP_ENV=development\nWINDOW_WIDTH=960\nWINDOW_HEIGHT=540\nDEBUG=true\n',
    env: {
      path: 'game/core/env.py',
      content: `from functools import lru_cache

from pydantic import ValidationError
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_env: str = "development"
    window_width: int = 960
    window_height: int = 540
    debug: bool = True


@lru_cache
def get_settings() -> Settings:
    """Validate the environment once. Exit with a readable report on failure."""
    try:
        return Settings()
    except ValidationError as e:
        names = ", ".join(str(err["loc"][0]).upper() for err in e.errors())
        raise SystemExit("Invalid environment configuration: " + names) from e
`,
    },
    files: ({ name }) => ({
      'requirements.txt': 'pygame-ce>=2.5.0\npillow>=11.0.0\npydantic-settings>=2.6\n# Optional (add when needed): numpy scipy numba pytmx pyinstaller pytest ruff\n',
      'game/__init__.py': '',
      'game/core/__init__.py': '',
      'game/main.py': `import pygame

from game.core.env import get_settings

settings = get_settings()


def main() -> None:
    pygame.init()
    screen = pygame.display.set_mode((settings.window_width, settings.window_height))
    pygame.display.set_caption("${name}")
    clock = pygame.time.Clock()
    font = pygame.font.SysFont(None, 36)
    small = pygame.font.SysFont(None, 24)

    player = pygame.Rect(80, 80, 32, 32)
    speed = 4
    running = True

    while running:
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                running = False

        keys = pygame.key.get_pressed()
        if keys[pygame.K_LEFT] or keys[pygame.K_a]:
            player.x -= speed
        if keys[pygame.K_RIGHT] or keys[pygame.K_d]:
            player.x += speed
        if keys[pygame.K_UP] or keys[pygame.K_w]:
            player.y -= speed
        if keys[pygame.K_DOWN] or keys[pygame.K_s]:
            player.y += speed

        screen.fill((30, 41, 59))
        pygame.draw.rect(screen, (250, 204, 21), player)
        title = font.render("${name}", True, (255, 255, 255))
        proof = small.render("Proof: game loop is working. Move with arrow keys/WASD.", True, (220, 252, 231))
        screen.blit(title, (24, 24))
        screen.blit(proof, (24, 60))
        pygame.display.flip()
        clock.tick(60)

    pygame.quit()


if __name__ == "__main__":
    main()
`,
      'README.md': `# ${name}

Starter Python pixel RPG/game built with Pygame-CE and VibeBackbone.

## MVP (quickest)

This starter includes:
- Pygame-CE window + game loop
- Player movement (arrow keys / WASD)
- Assets folders (sprites/maps/audio)
- Save folder
- Env config

## Run

\`\`\`bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m game.main
\`\`\`

## Proof it works

A window opens and shows: "Proof: game loop is working. Move with arrow keys/WASD."
You can move the yellow square.

## Production upgrades (when needed)

- Maps: add Tiled maps + \`pytmx\`
- Save/load: use \`sqlite3\` (or JSON for MVP)
- Math/sim/perf: add \`numpy\`, \`scipy\`, \`numba\`
- Media export/recording: install \`ffmpeg\` (system tool)
- Packaging: \`pyinstaller\`
- Quality: \`pytest\`, \`ruff\`
`,
    }),
  },

  unity: {
    label: 'Unity (C# / DOTS)',
    lang: 'C#',
    root: 'Assets/Scripts',
    dirs: ['Assets/Scenes', 'Assets/Prefabs', 'Assets/Art'],
    envExample: 'API_URL=http://localhost:8080\n',
    env: {
      path: 'Assets/Scripts/Core/Env.cs',
      content: `using System;
using System.Linq;

namespace Core
{
    public static class Env
    {
        public static string Get(string key, string fallback = null)
        {
            var v = Environment.GetEnvironmentVariable(key);
            return string.IsNullOrEmpty(v) ? fallback : v;
        }

        /// <summary>Call once at startup with the required variable names.</summary>
        public static void Validate(params string[] required)
        {
            var missing = required.Where(k => string.IsNullOrEmpty(Get(k))).ToArray();
            if (missing.Length > 0)
                throw new InvalidOperationException("Invalid environment configuration. Missing: " + string.Join(", ", missing));
        }
    }
}
`,
    },
    files: ({ name }) => ({
      'Assets/Scripts/Core/GameBootstrap.cs': `using UnityEngine;

namespace Core
{
    public class GameBootstrap : MonoBehaviour
    {
        private void Awake()
        {
            Env.Validate("API_URL");
            Debug.Log("Proof: ${name} is working.");
        }
    }
}
`,
      'README.md': `# ${name}

Starter Unity project structure built with VibeBackbone.

## Run

1. Create a 2D/3D project in Unity Hub.
2. Copy the \`Assets/\` folder from this project into your Unity project.
3. Add \`GameBootstrap\` to a scene object.
4. Set \`API_URL\` in your environment before launch.
`,
    }),
  },

  godot: {
    label: 'Godot 4 (GDScript)',
    lang: 'GDScript',
    root: 'scripts',
    dirs: ['scenes', 'assets'],
    envExample: 'API_URL=http://localhost:8080\n',
    env: {
      path: 'scripts/core/env.gd',
      content: `class_name Env
extends RefCounted

## Returns false (and logs) when any required variable is missing. Call once at startup.
static func validate(required: Array[String]) -> bool:
	var missing: Array[String] = []
	for key in required:
		if OS.get_environment(key).is_empty():
			missing.append(key)
	if not missing.is_empty():
		push_error("Invalid environment configuration. Missing: " + ", ".join(missing))
		return false
	return true

static func get_value(key: String, fallback: String = "") -> String:
	var value := OS.get_environment(key)
	return fallback if value.is_empty() else value
`,
    },
    files: ({ name }) => ({
      'project.godot': `[application]

config/name="${name}"
run/main_scene="res://scenes/main.tscn"
`,
      'scenes/main.tscn': `[gd_scene load_steps=2 format=3]

[ext_resource type="Script" path="res://scripts/main.gd" id="1_main"]

[node name="Main" type="Node2D"]
script = ExtResource("1_main")
`,
      'scripts/main.gd': `extends Node2D

func _ready() -> void:
	print("Proof: ${name} is working.")
`,
      'README.md': `# ${name}

Starter Godot project built with VibeBackbone.

## Run

1. Open this folder in Godot 4.
2. Press Play.

## Proof it works

When you press Play, the Output panel should show: Proof: ${name} is working.
`,
    }),
  },

  webgpu: {
    label: 'WebGPU / Three.js (Vite)',
    lang: 'TypeScript',
    root: 'src',
    dirs: ['src/render', 'src/assets', 'public'],
    ts: true,
    envExample: 'VITE_API_URL=http://localhost:8080\n',
    env: {
      path: 'src/env.ts',
      content: `import { z } from "zod";
function createEnvValidator<T extends z.ZodTypeAny>(schema: T, opts: { source?: Record<string, string | undefined>; exit?: boolean } = {}): z.infer<T> {
  const source = opts.source ?? process.env;
  const result = schema.safeParse(source);
  if (!result.success) {
    const missing = result.error.issues.map((i) => i.path.join(".")).join(", ");
    const msg = "Invalid environment: " + missing + ". Check .env";
    if (opts.exit === false) throw new Error(msg);
    console.error(msg);
    process.exit(1);
  }
  return result.data;
}

const schema = z.object({
  VITE_API_URL: z.string().url(),
});

const source = (import.meta as unknown as { env: Record<string, string | undefined> }).env;

export const env = createEnvValidator(schema, { source, exit: false });
`,
    },
    files: ({ name }) => ({
      'package.json': tsPackage({
        name,
        deps: { three: '^0.170.0' },
        devDeps: { typescript: '^5.6.3', vite: '^5.4.10', '@types/three': '^0.170.0', '@webgpu/types': '^0.1.50' },
        scripts: { dev: 'vite', build: 'vite build', preview: 'vite preview' },
      }),
      'index.html': `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${name}</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
`,
      'src/main.ts': `const app = document.getElementById('app');
if (app) {
  app.innerHTML = '<main style="font-family:sans-serif;padding:24px"><h1>${name}</h1><p>Your project is ready. Start building.</p><p style="margin-top:16px;padding:12px;background:#dcfce7;border:1px solid #86efac;border-radius:8px"><strong>Proof:</strong> ${name} is working.</p></main>';
}
`,
      'tsconfig.json': JSON.stringify({
        compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', strict: true, types: ['@webgpu/types'] },
        include: ['src']
      }, null, 2) + '\n',
      'README.md': `# ${name}

Starter WebGPU/Three.js project built with VibeBackbone.

## Run

\`\`\`bash
npm install
npm run dev
\`\`\`
`,
    }),
  },

  'c-cli': {
    track: 'advanced',
    label: 'C (Makefile CLI/systems starter)',
    lang: 'C',
    root: 'src',
    dirs: ['src', 'include', 'tests'],
    envExample: 'APP_NAME=my-c-app\n',
    env: { path: 'src/env.h', content: '#pragma once\n#define APP_NAME "my-c-app"\n' },
    files: ({ name }) => ({
      'Makefile': `CC=cc\nCFLAGS=-Wall -Wextra -std=c11 -Iinclude\n\nbuild:\n\t$(CC) $(CFLAGS) -o ${name} src/main.c\n\nrun: build\n\t./${name}\n\ntest:\n\t@echo \"No tests yet\"\n`,
      'src/main.c': `#include <stdio.h>\n\nint main(void) {\n    printf(\"Hello from ${name}\\n\");\n    return 0;\n}\n`,
      'README.md': `# ${name}\n\nC starter for build-your-own-x systems projects.\n\n## Run\n\n\`\`\`bash\nmake run\n\`\`\`\n`,
      '.gitignore': '*.o\n*.out\n' + name + '\n.env\n',
    }),
  },

  'cpp-cmake': {
    track: 'advanced',
    label: 'C++ (CMake starter)',
    lang: 'C++',
    root: 'src',
    dirs: ['src', 'include', 'tests'],
    envExample: 'APP_NAME=my-cpp-app\n',
    env: { path: 'src/env.hpp', content: '#pragma once\n#define APP_NAME "my-cpp-app"\n' },
    files: ({ name }) => ({
      'CMakeLists.txt': `cmake_minimum_required(VERSION 3.20)\nproject(${name} LANGUAGES CXX)\nset(CMAKE_CXX_STANDARD 20)\nadd_executable(${name} src/main.cpp)\n`,
      'src/main.cpp': `#include <iostream>\nint main() {\n    std::cout << "Hello from ${name}" << std::endl;\n    return 0;\n}\n`,
      'README.md': `# ${name}\n\nC++ starter for renderer/engine/tool projects.\n\n## Build/Run\n\n\`\`\`bash\ncmake -S . -B build\ncmake --build build\n./build/${name}\n\`\`\`\n`,
      '.gitignore': 'build/\n.env\n',
    }),
  },

  'rust-cli': {
    track: 'advanced',
    label: 'Rust CLI/systems starter',
    lang: 'Rust',
    root: 'src',
    dirs: ['src'],
    envExample: 'APP_NAME=my-rust-app\n',
    env: { path: 'src/env.rs', content: 'pub const APP_NAME: &str = "my-rust-app";\n' },
    files: ({ name }) => ({
      'Cargo.toml': `[package]\nname = "${name.replace(/[^a-zA-Z0-9_-]/g,'-').toLowerCase()}"\nversion = "0.1.0"\nedition = "2021"\n\n[dependencies]\n`,
      'src/main.rs': `fn main() {\n    println!(\"Hello from ${name}\");\n}\n`,
      'README.md': `# ${name}\n\nRust starter for CLI/systems/build-your-own-x projects.\n\n## Run\n\n\`\`\`bash\ncargo run\n\`\`\`\n`,
      '.gitignore': 'target/\n.env\n',
    }),
  },

  verilog: {
    track: 'advanced',
    label: 'Verilog (FPGA/processor starter)',
    lang: 'Verilog',
    root: 'src',
    dirs: ['src'],
    envExample: 'SIM=1\n',
    env: { path: 'src/config.vh', content: "`define SIM 1\n" },
    files: ({ name }) => ({
      'src/top.v': `module top;\n  initial begin\n    $display("Hello from ${name}");\n    $finish;\n  end\nendmodule\n`,
      'Makefile': `sim:\n\tiverilog -o sim src/top.v && vvp sim\n`,
      'README.md': `# ${name}\n\nVerilog starter (build-your-own-processor/FPGA experiments).\n\n## Simulate\n\n\`\`\`bash\nmake sim\n\`\`\`\n`,
      '.gitignore': 'sim\n*.vcd\n.env\n',
    }),
  },

  'os-barebones': {
    track: 'advanced',
    label: 'OS barebones (C/ASM starter, experimental)',
    lang: 'C/ASM',
    root: 'src',
    dirs: ['src', 'boot'],
    envExample: 'ARCH=x86_64\n',
    env: { path: 'src/env.h', content: '#pragma once\n#define ARCH "x86_64"\n' },
    files: ({ name }) => ({
      'src/kernel.c': `void kernel_main(void) {\n    const char *msg = "Hello from ${name} kernel";\n    volatile char *vga = (volatile char*)0xB8000;\n    for (int i = 0; msg[i]; i++) { vga[i*2] = msg[i]; vga[i*2+1] = 0x0f; }\n    for (;;) {}\n}\n`,
      'boot/boot.S': `.section .text\n.global _start\n_start:\n    call kernel_main\n1:  jmp 1b\n`,
      'README.md': `# ${name}\n\nExperimental OS barebones starter.\n\nNeeds cross-compiler + QEMU/boot tooling. VibeBackbone creates the starter files; toolchain setup is manual.\n`,
      '.gitignore': '*.o\n*.bin\n*.iso\nbuild/\n.env\n',
    }),
  },
};

export const GITIGNORE_BASE = ['.env', '.env.local', '.DS_Store'];
export const GITIGNORE_BY_STACK = {
  nextjs: ['node_modules/', '.next/', 'dist/'],
  nuxt: ['node_modules/', '.nuxt/', '.output/', 'dist/'],
  'static-site': ['node_modules/', 'dist/'],
  expo: ['node_modules/', '.expo/', 'dist/'],
  webgpu: ['node_modules/', 'dist/'],
  pygame: ['__pycache__/', '.venv/', '*.pyc', 'saves/*.db'],
  flutter: ['.dart_tool/', 'build/', '.flutter-plugins*'],
  swiftui: ['.build/', 'DerivedData/', 'xcuserdata/'],
  compose: ['build/', '.gradle/', 'local.properties'],
  go: ['bin/'],
  fastapi: ['__pycache__/', '.venv/', '*.pyc'],
  'node-api': ['node_modules/', 'dist/'],
  'python-script': ['__pycache__/', '.venv/', '*.pyc'],
  'node-script': ['node_modules/', 'dist/'],
  'rust-axum': ['target/'],
  unity: ['Library/', 'Temp/', 'Logs/', 'obj/', 'UserSettings/'],
  godot: ['.godot/', '*.translation'],
  'c-cli': ['*.o', '*.out', 'build/'],
  'cpp-cmake': ['build/', 'cmake-build-*/'],
  'rust-cli': ['target/'],
  verilog: ['sim', '*.vcd', '*.out'],
  'os-barebones': ['*.o', '*.bin', '*.iso', 'build/'],
};
