export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type AppStackParamList = {
  Home: undefined;
  Groups: undefined;
  CreateGroup: undefined;
  GroupDetail: { groupId: string };
  JoinGroup: { code?: string };
};
