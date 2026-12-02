/**
 * readme-first-screen — the FRONT PAGE's first screen is a contract, not a style preference.
 *
 * WHY THIS EXISTS. The landing README once opened with a version notice and two security-advisory
 * paragraphs before it said what the tool does or how to try it. Every fact in those paragraphs was
 * true and is kept, but a reader deciding in a few seconds never reached the install command. The
 * fix moved the detail into a linked "Security and evidence boundary" section; this suite keeps it
 * there, so the first screen cannot quietly grow back into a release changelog.
 *
 * The contract, over the first FIRST_SCREEN_LINES source lines of README.md:
 *   1. the page's single H1 comes first, followed by a one-paragraph promise;
 *   2. a hero image sits inside the marked, replaceable hero slot, with real alt text and an asset
 *      that exists in the tree;
 *   3. an agent install path comes first, then the npm install of the CURRENT release; the agent
 *      commands name the marketplace and plugin that the checked-in manifests actually declare;
 *   4. the security section is linked, and no advisory or release-identity detail appears before
 *      the first install command;
 *   5. the security section still exists and still names every advisory the page mentions.
 *
 * Direction of repair: if this reds because the hero, install path or link moved, move them back
 * above the fold; if it reds because a manifest or the release changed, update the page to match.
 * Never widen FIRST_SCREEN_LINES to make a longer preamble fit.
 *
 * No network, no engine: pure filesystem reads.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const README = readFileSync(join(ROOT, 'README.md'), 'utf8').replace(/\r\n/g, '\n');
const LINES = README.split('\n');
const RELEASE = JSON.parse(readFileSync(join(ROOT, 'release-state.json'), 'utf8')) as { currentVersion: string };
const MARKETPLACE = JSON.parse(readFileSync(join(ROOT, '.claude-plugin', 'marketplace.json'), 'utf8')) as {
  name: string;
  plugins: { name: string }[];
};

/** Source lines that make up the first rendered screen (banner markup included). */
const FIRST_SCREEN_LINES = 60;
const FIRST_SCREEN = LINES.slice(0, FIRST_SCREEN_LINES).join('\n');
const SECURITY_HEADING = '## Security and evidence boundary';
const SECURITY_ANCHOR = '#security-and-evidence-boundary';
const HERO_BEGIN = '<!-- first-screen:hero-slot:begin';
const HERO_END = '<!-- first-screen:hero-slot:end -->';

/** 0-based line of the first line containing `needle`, or -1. */
const lineOf = (needle: string) => LINES.findIndex((line) => line.includes(needle));

describe('README first screen — hook first, detail below the fold', () => {
  it('opens with one H1 and a promise paragraph', () => {
    const headings = LINES.map((line, i) => ({ line, i })).filter(({ line }) => /^#{1,6}\s/.test(line));
    expect(headings[0]?.line, 'the first heading on the page must be the H1').toMatch(/^# \S/);
    expect(LINES.filter((line) => /^# /.test(line)), 'the page carries exactly one H1').toHaveLength(1);
    const h1 = headings[0]!.i;
    expect(h1, 'the H1 must sit at the top of the page, under the banner only').toBeLessThan(12);
    // The docs-site landing lifts "H1 + first paragraph" into its hero, so the paragraph must be
    // the very next block, and it must be prose, not markup.
    const next = LINES.slice(h1 + 1).find((line) => line.trim() !== '');
    expect(next, 'the H1 must be followed directly by the promise paragraph').toBeDefined();
    expect(next!.trim().startsWith('<'), 'the promise paragraph must be markdown prose').toBe(false);
  });

  it('carries the hero inside the replaceable slot, with alt text and a real asset', () => {
    const begin = lineOf(HERO_BEGIN);
    const end = lineOf(HERO_END);
    expect(begin, 'hero slot begin marker is missing').toBeGreaterThanOrEqual(0);
    expect(end, 'hero slot end marker is missing').toBeGreaterThan(begin);
    expect(end, `hero slot must close within the first ${FIRST_SCREEN_LINES} lines`).toBeLessThan(FIRST_SCREEN_LINES);

    const slot = LINES.slice(begin + 1, end).join('\n');
    const images = [...slot.matchAll(/<img\s[^>]*>/g)].map((m) => m[0]);
    expect(images, 'the hero slot holds exactly one <img>').toHaveLength(1);
    const src = /\ssrc="([^"]+)"/.exec(images[0]!)?.[1];
    const alt = /\salt="([^"]*)"/.exec(images[0]!)?.[1] ?? '';
    expect(src, 'hero <img> needs a src').toBeDefined();
    expect(alt.trim().length, 'hero <img> needs real alt text').toBeGreaterThan(40);
    if (!/^https:\/\//.test(src!)) {
      expect(existsSync(join(ROOT, src!)), `hero asset ${src} does not exist in the tree`).toBe(true);
    }
  });

  it('puts the agent install path first, then the npm install of the current release', () => {
    const plugin = MARKETPLACE.plugins[0]!.name;
    const marketplaceAdd = '/plugin marketplace add blueprint-conformance/bce';
    const pluginInstall = `/plugin install ${plugin}@${MARKETPLACE.name}`;
    const npmInstall = `npm install --save-dev --save-exact bce-engine@${RELEASE.currentVersion}`;

    for (const command of [marketplaceAdd, pluginInstall, npmInstall]) {
      const at = lineOf(command);
      expect(at, `first screen is missing the install command: ${command}`).toBeGreaterThanOrEqual(0);
      expect(at, `${command} must appear within the first ${FIRST_SCREEN_LINES} lines`).toBeLessThan(FIRST_SCREEN_LINES);
    }
    expect(lineOf(marketplaceAdd), 'the agent path comes before the npm path').toBeLessThan(lineOf(npmInstall));
    expect(lineOf(HERO_END), 'the hero comes before the install commands').toBeLessThan(lineOf(marketplaceAdd));
  });

  it('links the security section and keeps advisory detail below the first install command', () => {
    expect(FIRST_SCREEN, 'the first screen must link the security section').toContain(`(${SECURITY_ANCHOR})`);
    const firstInstall = lineOf('/plugin marketplace add blueprint-conformance/bce');
    const preamble = LINES.slice(0, firstInstall).join('\n');
    for (const detail of ['GHSA-', 'Current registry release', 'trust anchor', 'dist.integrity']) {
      expect(preamble.includes(detail), `"${detail}" belongs below the fold, not above the install path`).toBe(false);
    }
  });

  it('keeps the security section, and it names every advisory the page mentions', () => {
    const start = LINES.indexOf(SECURITY_HEADING);
    expect(start, `README lost its "${SECURITY_HEADING}" section`).toBeGreaterThan(0);
    const rest = LINES.slice(start + 1);
    const stop = rest.findIndex((line) => /^## /.test(line));
    const section = (stop < 0 ? rest : rest.slice(0, stop)).join('\n');

    const advisories = new Set(README.match(/GHSA(?:-[0-9a-z]{4}){3}/g) ?? []);
    expect(advisories.size, 'the page names no advisory; this check would be vacuous').toBeGreaterThan(0);
    for (const id of advisories) {
      expect(section, `the security section no longer describes ${id}`).toContain(id);
    }
    expect(section).toContain(`registry release: v${RELEASE.currentVersion}`);
    expect(section, 'the evidence boundary must stay in the security section').toContain(
      'A score of 100 means the implemented checks passed over the observed surface',
    );
  });
});
