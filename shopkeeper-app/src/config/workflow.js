const WORKFLOW_STEPS = [
  { key: 'assigned', label: 'Order assigned to shop', icon: 'receipt-outline' },
  { key: 'accepted', label: 'Order accepted', icon: 'checkmark-outline' },
  { key: 'review', label: 'Review customer list & preferences', icon: 'list-outline' },
  { key: 'checkAvailability', label: 'Check item availability', icon: 'help-circle-outline' },
  { key: 'alternatives', label: 'Record alternatives / partials', icon: 'swap-horizontal-outline' },
  { key: 'confirmPrice', label: 'Confirm final price / bill', icon: 'cash-outline' },
  { key: 'picking', label: 'Start picking items', icon: 'basket-outline' },
  { key: 'picked', label: 'All items picked', icon: 'checkmark-done-outline' },
  { key: 'packing', label: 'Packing', icon: 'cube-outline' },
  { key: 'packed', label: 'Packed & ready', icon: 'bag-handle-outline' },
  { key: 'handedOver', label: 'Handed to delivery partner', icon: 'bicycle-outline' },
  { key: 'awaitingDelivery', label: 'Awaiting delivery confirmation', icon: 'time-outline' }
];

export function getNextStep(progress) {
  const done = Array.isArray(progress) ? progress.map(entry => entry.step) : [];
  return WORKFLOW_STEPS.find(step => !done.includes(step.key)) || null;
}

export function getStepIndex(progress) {
  const done = Array.isArray(progress) ? progress.map(entry => entry.step) : [];
  return WORKFLOW_STEPS.filter(step => done.includes(step.key)).length;
}

export { WORKFLOW_STEPS };
