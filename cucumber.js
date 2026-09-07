module.exports = {
  default: {
    paths: ['features/**/*.feature'],
    require: ['features/support/**/*.js', 'features/step_definitions/**/*.js'],
    format: [
      'summary',
      'progress-bar',
      ['json', 'report/cucumber-report.json'],
      ['html', 'report/cucumber-report.html'],
    ],
  },
};
