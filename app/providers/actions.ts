"use server";
import {createClient} from "../lib/supabase/server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
export async function createProviderAction(data:FormData){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/account");
 const name=String(data.get("display_name")||"").trim();const country=String(data.get("country_code")||"").toUpperCase().slice(0,2);const website=String(data.get("website_url")||"").trim();const description=String(data.get("description")||"").trim();
 if(name.length<2)redirect("/providers?error=name");
 const {error}=await db.from("owm_v2_providers").insert({owner_id:user.id,display_name:name,headquarters_country:country||null,website_url:website||null,description:{en:description},status:"draft",verification_status:"unverified"});
 if(error)redirect("/providers?error=save");revalidatePath("/providers");redirect("/providers?created=1");
}
