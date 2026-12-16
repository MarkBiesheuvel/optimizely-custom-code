/**
 * Writes every experiment / campaign this visitor is bucketed into (in the
 * current snippet) to the hidden field Web_CRO_Test_Data on inline forms.
 * Location: Optimizely > Settings > JavaScript (Project JavaScript)
 */
window.optimizely = window.optimizely || [];

{ // block scope keeps these names out of the page's global scope
  const testDataSelector = 'input[name="Web_CRO_Test_Data"]';
  let testDataInput; // waitForElement promise, created once utils exists

  const getTestData = () => {
    const state = window.optimizely.get('state');
    return Object.keys(state.getCampaignStates())
      .map((campaignId) => state.getDecisionString({ campaignId, shouldCleanString: true }))
      .filter(Boolean)
      .join(',');
  };

  const update = () => {
    testDataInput = testDataInput || window.optimizely.get('utils').waitForElement(testDataSelector);
    testDataInput.then((input) => {
      input.value = getTestData();
    });
  };

  // activated: every page load, so pages without experiments still get the history.
  // campaignDecided: experiments that activate later (scroll, click, callback).
  ['activated', 'campaignDecided'].forEach((name) => {
    window.optimizely.push({
      type: 'addListener',
      filter: { type: 'lifecycle', name },
      handler: update
    });
  });
}