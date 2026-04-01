import { v2 as webdav } from 'webdav-server';
import dotenv from 'dotenv';

dotenv.config();

export interface AuthContext {
  userManager: webdav.SimpleUserManager;
  privilegeManager: webdav.SimplePathPrivilegeManager;
}

export function createAuthContext(): AuthContext {
  const userManager = new webdav.SimpleUserManager();
  const privilegeManager = new webdav.SimplePathPrivilegeManager();
  
  const username = process.env.WEBDAV_USER || 'admin';
  const password = process.env.WEBDAV_PASSWORD || 'password';

  // addUser returns the IUser object directly
  const user = userManager.addUser(username, password, true);
  
  // Now we have the user object to set rights
  privilegeManager.setRights(user, '/', ['all']);
  
  return { userManager, privilegeManager };
}
