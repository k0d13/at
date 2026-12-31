// Writes the changelog entries for `changeset version`, in the default format

import git from '@changesets/cli/changelog';

export default {
  getReleaseLine: git.getReleaseLine,
  // Every package shares one version, so listing updates to the others adds a line for each of
  // their changes
  getDependencyReleaseLine: () => '',
};
