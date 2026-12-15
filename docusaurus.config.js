// @ts-check
import {themes as prismThemes} from 'prism-react-renderer';

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'XRP Nano Intro to Robotics',
  tagline: 'Build a robot, teach it to sense and move, then play the game',
  favicon: 'img/favicon.ico',

  future: {
    v4: true,
  },

  // Served as a GitHub Pages project site at
  // https://bradamiller.github.io/LearningTheNano/. The repo name and baseUrl must
  // match, or every image and link 404s. To move to a custom subdomain later
  // (like learningpython.bradhouse.com), set url to that domain, set baseUrl to
  // '/', and add static/CNAME holding the domain. See CLAUDE.md.
  url: 'https://bradamiller.github.io',
  baseUrl: '/LearningTheNano/',

  organizationName: 'bradamiller',
  projectName: 'LearningTheNano',

  onBrokenLinks: 'warn',
  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  // XRP brand typeface (Montserrat), matched to experiential.bot
  stylesheets: [
    'https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700&display=swap',
  ],

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          routeBasePath: '/', // docs are the site root, like a curriculum
          sidebarPath: './sidebars.js',
          editUrl: undefined,
          showLastUpdateTime: false,
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      colorMode: {
        defaultMode: 'light',
        respectPrefersColorScheme: true,
      },
      docs: {
        sidebar: {
          hideable: true,
        },
      },
      navbar: {
        title: 'XRP Nano Intro to Robotics',
        logo: {
          alt: 'XRP Robot',
          src: 'img/logo.svg',
        },
        items: [
          {
            type: 'docSidebar',
            sidebarId: 'curriculumSidebar',
            position: 'left',
            label: 'Curriculum',
          },
          {
            type: 'docSidebar',
            sidebarId: 'teacherGuideSidebar',
            position: 'left',
            label: 'Teacher Guide',
          },
          {
            // Temporary planning page: remove once the lessons are mostly written.
            type: 'doc',
            docId: 'outline/index',
            position: 'left',
            label: 'Outline',
          },
          {
            href: 'https://xrpcode.wpi.edu',
            label: 'XRP Code IDE',
            position: 'right',
          },
          {
            href: 'https://github.com/bradamiller/LearningTheNano',
            label: 'GitHub',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: 'Course',
            items: [
              {label: 'Module 1: Getting Started', to: '/module-01-getting-started/lesson-00-overview'},
              {label: 'Module 2: Driving', to: '/module-02-driving/lesson-00-overview'},
              {label: 'Module 3: Measuring Distance', to: '/module-03-measuring-distance/lesson-00-overview'},
              {label: 'Module 4: Line Following', to: '/module-04-line-following/lesson-00-overview'},
              {label: 'Module 5: Manipulation', to: '/module-05-manipulation/lesson-00-overview'},
              {label: 'Module 6: Teleop', to: '/module-06-teleop/lesson-00-overview'},
              {label: 'Module 7: Game Strategy', to: '/module-07-game-strategy/lesson-00-overview'},
            ],
          },
          {
            title: 'Resources',
            items: [
              {label: 'XRP Code IDE', href: 'https://xrpcode.wpi.edu'},
              {label: 'XRP User Guide', href: 'https://xrpusersguide.readthedocs.io/'},
              {label: 'Support Forum', href: 'https://xrp.discourse.group/'},
            ],
          },
        ],
        copyright: `XRP Nano Intro to Robotics · Licensed under the <a href="https://www.gnu.org/licenses/gpl-3.0.html">GNU GPL v3.0</a>`,
      },
      prism: {
        theme: prismThemes.github,
        darkTheme: prismThemes.dracula,
        additionalLanguages: ['python'],
      },
    }),
};

export default config;
