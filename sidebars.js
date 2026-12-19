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
        'module-01-getting-started/lesson-01-assembling-the-nano',
        'module-01-getting-started/lesson-02-robot-components',
        'module-01-getting-started/lesson-03-using-xrpcode',
        'module-01-getting-started/lesson-04-driving-shapes',
      ],
    },
    {
      type: 'category',
      label: 'Module 2 · Driving',
      collapsed: true,
      items: [
        'module-02-driving/lesson-00-overview',
        'module-02-driving/lesson-01-motors-and-effort',
        'module-02-driving/lesson-02-encoders-and-distance',
        'module-02-driving/lesson-03-turning-with-the-imu',
        'module-02-driving/lesson-04-loops-and-reusable-blocks',
      ],
    },
    {
      type: 'category',
      label: 'Module 3 · Measuring Distance',
      collapsed: true,
      items: [
        'module-03-measuring-distance/lesson-00-overview',
        'module-03-measuring-distance/lesson-01-the-rangefinder',
        'module-03-measuring-distance/lesson-02-proportional-stopping',
      ],
    },
    {
      type: 'category',
      label: 'Module 4 · Line Following',
      collapsed: true,
      items: [
        'module-04-line-following/lesson-00-overview',
        'module-04-line-following/lesson-01-the-line-sensor',
        'module-04-line-following/lesson-02-line-following',
        'module-04-line-following/lesson-03-two-sensor-line-following',
      ],
    },
    {
      type: 'category',
      label: 'Module 5 · Manipulation',
      collapsed: true,
      items: [
        'module-05-manipulation/lesson-00-overview',
        'module-05-manipulation/lesson-01-servos-and-mechanisms',
      ],
    },
    {
      type: 'category',
      label: 'Module 6 · Teleop',
      collapsed: true,
      items: [
        'module-06-teleop/lesson-00-overview',
        'module-06-teleop/lesson-01-gamepad-or-keyboard',
        'module-06-teleop/lesson-02-driving-with-a-game-controller',
        'module-06-teleop/lesson-03-controller-buttons-and-a-practice-match',
      ],
    },
    {
      type: 'category',
      label: 'Module 7 · Game Strategy',
      collapsed: true,
      items: [
        'module-07-game-strategy/lesson-00-overview',
        'module-07-game-strategy/lesson-01-competition-strategy',
      ],
    },
  ],
  teacherGuideSidebar: ['teacher-guide/index', 'teacher-guide/course-design'],
};

export default sidebars;
