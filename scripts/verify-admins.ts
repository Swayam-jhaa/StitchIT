import { config } from "dotenv";
import { resolve } from "path";
import { createClerkClient } from "@clerk/backend";

// Load environment variables
config({ path: resolve(__dirname, "../.env.local") });
config({ path: resolve(__dirname, "../.env") });

const clerkClient = createClerkClient({
  secretKey: process.env.CLERK_SECRET_KEY,
});

async function main() {
  const emails = ["admin1@stitchit.com", "admin2@stitchit.com", "admin3@stitchit.com"];

  for (const email of emails) {
    try {
      console.log(`Verifying email for: ${email}`);
      const usersResponse = await clerkClient.users.getUserList({ emailAddress: [email] });
      
      if (usersResponse.data.length === 0) {
        console.log(`User ${email} not found.`);
        continue;
      }
      
      const user = usersResponse.data[0];
      const emailObj = user.emailAddresses.find(e => e.emailAddress === email);
      
      if (emailObj) {
        // Unfortunately Clerk SDK doesn't expose a direct updateEmailAddress method that lets you change verification status via the emailAddresses object directly like this, but we can update the primary email verification via a fetch call to Clerk API or the new method.
        // Let's use the explicit fetch approach if the SDK doesn't have it, but wait, SDK DOES have clerkClient.emails.updateEmailAddress(id, { verified: true }) 
        // Wait, it is clerkClient.emailAddresses.updateEmailAddress(...) in newer versions. But wait, we can also just create the user with skipPasswordChecks or pass emailAddress as verified?
        // Let's try the fetch approach to be safe since SDK typings are finicky.
        
        const res = await fetch(`https://api.clerk.com/v1/emails/${emailObj.id}`, {
          method: "PATCH",
          headers: {
            "Authorization": `Bearer ${process.env.CLERK_SECRET_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ verified: true })
        });
        
        if (!res.ok) {
           console.log("Fetch approach failed, trying email_addresses endpoint...");
           const res2 = await fetch(`https://api.clerk.com/v1/email_addresses/${emailObj.id}`, {
             method: "PATCH",
             headers: {
               "Authorization": `Bearer ${process.env.CLERK_SECRET_KEY}`,
               "Content-Type": "application/json"
             },
             body: JSON.stringify({ verified: true })
           });
           
           if (!res2.ok) {
               console.log("Failed to verify:", await res2.text());
           } else {
               console.log(`✅ Verified ${email}`);
           }
        } else {
           console.log(`✅ Verified ${email}`);
        }
      }
    } catch (e: any) {
      console.error("Error:", e.message);
    }
  }
}

main();
