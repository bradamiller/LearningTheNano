// @ts-check

/**
 * Curriculum sidebar. Mirrors the module/lesson folder structure.
 * Modules follow the Curriculum tab of the NanoXRP Project Plan. Each module
 * starts with an overview page; add a lesson's doc id under its module as the
 * lesson is written.
 *
 * @type {import('@docusaurus/plugin-content-docs').SidebarsConfig}
 */
const module = (folder, label, collapsed = true) => ({
  type: 'category',
  label,
  collapsed,
  items: [`${folder}/lesson-00-overview`],
});

const sidebars = {
  curriculumSidebar: [
    'how-this-course-works',
    module('module-01-getting-started', 'Module 1 · Getting Started', false),
    module('module-02-driving', 'Module 2 · Driving'),
    module('module-03-measuring-distance', 'Module 3 · Measuring Distance'),
    module('module-04-line-following', 'Module 4 · Line Following'),
    module('module-05-manipulation', 'Module 5 · Manipulation'),
    module('module-06-teleop', 'Module 6 · Teleop'),
    module('module-07-game-strategy', 'Module 7 · Game Strategy'),
  ],
  teacherGuideSidebar: ['teacher-guide/index'],
};

export default sidebars;
