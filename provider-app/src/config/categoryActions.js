const GROUPS = [
  {
    key: 'grocery',
    formIds: ['freshMarket', 'customMarket'],
    finishLabel: 'Delivered',
    steps: [
      { key: 'shopping', label: 'Shopping', icon: 'basket-outline' },
      { key: 'packed', label: 'Packed', icon: 'cube-outline' },
      { key: 'outForDelivery', label: 'Out for delivery', icon: 'bicycle-outline' }
    ]
  },
  {
    key: 'meat',
    formIds: ['meatMarket'],
    finishLabel: 'Delivered',
    steps: [
      { key: 'weightConfirmed', label: 'Weight confirmed', icon: 'scale-outline' },
      { key: 'packed', label: 'Packed', icon: 'cube-outline' },
      { key: 'outForDelivery', label: 'Out for delivery', icon: 'bicycle-outline' }
    ]
  },
  {
    key: 'puja',
    formIds: ['pujaMarket'],
    finishLabel: 'Delivered',
    steps: [
      { key: 'itemsCollected', label: 'Items collected', icon: 'basket-outline' },
      { key: 'packed', label: 'Packed', icon: 'cube-outline' },
      { key: 'outForDelivery', label: 'Out for delivery', icon: 'bicycle-outline' }
    ]
  },
  {
    key: 'medicine',
    formIds: ['medicineMarket'],
    finishLabel: 'Delivered',
    steps: [
      { key: 'prescriptionChecked', label: 'Prescription checked', icon: 'clipboard-outline' },
      { key: 'packed', label: 'Packed', icon: 'cube-outline' },
      { key: 'outForDelivery', label: 'Out for delivery', icon: 'bicycle-outline' }
    ]
  },
  {
    key: 'restaurant',
    formIds: ['restaurantOrder'],
    finishLabel: 'Delivered',
    steps: [
      { key: 'orderCollected', label: 'Order collected', icon: 'bag-handle-outline' },
      { key: 'outForDelivery', label: 'Out for delivery', icon: 'bicycle-outline' }
    ]
  },
  {
    key: 'driver',
    formIds: ['driverOnly', 'carDriver', 'totoService'],
    finishLabel: 'Dropped',
    steps: [
      { key: 'pickedUp', label: 'Picked up', icon: 'person-add-outline' },
      { key: 'tripStarted', label: 'Trip started', icon: 'play-outline' }
    ]
  },
  {
    key: 'repair',
    formIds: ['electrician', 'plumber', 'bathCleaner', 'gasRefill', 'masseur'],
    finishLabel: 'Work completed',
    steps: [
      { key: 'onSite', label: 'On site', icon: 'location-outline' },
      { key: 'diagnosisDone', label: 'Diagnosis done', icon: 'clipboard-outline' }
    ]
  },
  {
    key: 'cooking',
    formIds: ['emergencyChef', 'partyChef', 'eventOnly'],
    finishLabel: 'Served',
    steps: [
      { key: 'ingredientsArranged', label: 'Ingredients arranged', icon: 'basket-outline' },
      { key: 'cookingStarted', label: 'Cooking started', icon: 'flame-outline' }
    ]
  }
];

const COMMON = { key: 'common', finishLabel: 'Complete task', steps: [] };

export function getActionConfig(task) {
  const formId = task?.formId || task?.availabilityId || '';
  return GROUPS.find(group => group.formIds.includes(formId)) || COMMON;
}

export function getRecordedStages(task) {
  const history = Array.isArray(task?.statusHistory) ? task.statusHistory : [];
  return history.filter(entry => typeof entry?.stage === 'string');
}

export function getNextStep(config, task) {
  const recorded = getRecordedStages(task).map(entry => entry.stage);
  return config.steps.find(step => !recorded.includes(step.key)) || null;
}

export function getAllStageLabels() {
  const labels = new Set([COMMON.finishLabel]);
  GROUPS.forEach(group => {
    labels.add(group.finishLabel);
    group.steps.forEach(step => labels.add(step.label));
  });
  return [...labels];
}
