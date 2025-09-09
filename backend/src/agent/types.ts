export interface Action {
  tool: string;
  args: any;
}

export interface Plan {
  thought: string;
  actions: Action[];
}