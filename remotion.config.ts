import { Config } from "@remotion/cli/config";

// Each concurrent frame is a headless Chrome tab; 2 is safe on a 16 GB laptop.
Config.setConcurrency(Number(process.env.PAPERTALK_CONCURRENCY) || 2);
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(92);
Config.setCrf(18);
Config.setOverwriteOutput(true);

// Films made in code (docs/film.md) import the engine as "papertalk/kit/3d", from wherever their folder is.
// Remotion runs this file from the project root, so cwd is this copy of papertalk.
const SRC = `${process.cwd()}/src`;
Config.overrideWebpackConfig((c) => ({
  ...c,
  resolve: { ...c.resolve, alias: { ...(c.resolve?.alias as Record<string, string> | undefined), papertalk: SRC } },
}));
