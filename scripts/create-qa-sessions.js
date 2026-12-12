const { chromium } = require('@playwright/test');
const { writeFile, mkdir } = require('node:fs/promises');

const web = 'http://localhost:3100';
const work = '.tmp/h010-v5';
const users = [
  { role: 'Owner', email: 'owner@youngkingz.local', password: 'YoungKingz-E2E!26' },
  { role: 'Barber', email: 'barber@youngkingz.local', password: 'YoungKingz-E2E!26' },
  { role: 'Reception', email: 'receptionist@youngkingz.local', password: 'YoungKingz-E2E!26' },
];

async function createSession(role, email, password) {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  
  try {
    await page.goto(web + '/login');
    await page.getByLabel('Correo', { exact: true }).fill(email);
    await page.getByLabel('Contraseña', { exact: true }).fill(password);
    const signed = page.waitForResponse((response) => new URL(response.url()).pathname === '/auth/v1/token' && response.request().method() === 'POST');
    await page.getByRole('button', { name: 'Ingresar', exact: true }).click();
    const response = await signed;
    if (response.status() !== 200) {
      throw new Error(`Login failed for ${role}: ${response.status()}`);
    }
    // Wait for navigation to complete
    await page.waitForURL((url) => url.pathname === '/resumen' || url.pathname === '/agenda', { timeout: 10000 });
    
    const cookies = await context.cookies();
    await writeFile(work + '/session-' + role + '.json', JSON.stringify({ cookies }, null, 2));
    console.log(`Created session for ${role}`);
  } finally {
    await browser.close();
  }
}

async function main() {
  await mkdir(work, { recursive: true });
  for (const user of users) {
    await createSession(user.role, user.email, user.password);
  }
  console.log('All sessions created');
}

main().catch(console.error);