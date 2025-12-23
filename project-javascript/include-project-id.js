// Initialize the Optimizely global variable
window.optimizely = window.optimizely || [];

// Wait until it's possible to get data
window.optimizely.push({
  type: 'addListener',
  filter: {
    type: 'lifecycle',
    name: 'initialized'
  },
  handler: () => {
    // Get project ID
    const { projectId } = window.optimizely.get('data');
    // Push as user attribute
    window.optimizely.push({
        type: 'user',
        attributes: { projectId }
    });
  }
});