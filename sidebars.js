// @ts-check

/**
 * Curriculum sidebar. Mirrors the module/lesson folder structure.
 * Modules follow the Curriculum tab of the NanoXRP Project Plan. Each module
 * starts with an overview page. Add a new lesson's doc id under its module.
 *
 * @type {import('@docusaurus/plugin-content-docs').SidebarsConfig}
 */
const sidebars = {
  curriculumSidebar: [
    'how-this-course-works',
    {
      type: 'category',
      label: 'Module 1 · Getting Started',
      collapsed: false,
      items: [
        'module-01-getting-started/lesson-00-overview',
        'module-01-getting-started/lesson-01-build-your-nano',
        'module-01-getting-started/lesson-02-meet-the-parts',
        'module-01-getting-started/lesson-03-getting-started-with-xrpcode',
        'module-01-getting-started/lesson-04-your-first-program',
      ],
    },
    {
      type: 'category',
      label: 'Module 2 · Driving',
      collapsed: true,
      items: [
        'module-02-driving/lesson-00-overview',
        'module-02-driving/lesson-01-first-moves',
        'module-02-driving/lesson-02-exactly-how-far',
        'module-02-driving/lesson-03-turning-true',
        'module-02-driving/lesson-04-plan-the-mission',
      ],
    },
    {
      type: 'category',
      label: 'Module 3 · Measuring Distance',
      collapsed: true,
      items: [
        'module-03-measuring-distance/lesson-00-overview',
        'module-03-measuring-distance/lesson-01-seeing-ahead',
      ],
    },
    {
      type: 'category',
      label: 'Module 4 · Line Following',
      collapsed: true,
      items: [
        'module-04-line-following/lesson-00-overview',
        'module-04-line-following/lesson-01-reading-the-floor',
        'module-04-line-following/lesson-02-following-the-line',
      ],
    },
    {
      type: 'category',
      label: 'Module 5 · Manipulation',
      collapsed: true,
      items: [
        'module-05-manipulation/lesson-00-overview',
        'module-05-manipulation/lesson-01-moving-things',
      ],
    },
    {
      type: 'category',
      label: 'Module 6 · Teleop',
      collapsed: true,
      items: [
        'module-06-teleop/lesson-00-overview',
        'module-06-teleop/lesson-01-driving-with-a-controller',
        'module-06-teleop/lesson-02-buttons-and-the-practice-match',
      ],
    },
    {
      type: 'category',
      label: 'Module 7 · Game Strategy',
      collapsed: true,
      items: [
        'module-07-game-strategy/lesson-00-overview',
        'module-07-game-strategy/lesson-01-game-day',
      ],
    },
  ],
  teacherGuideSidebar: ['teacher-guide/index'],
};

export default sidebars;
