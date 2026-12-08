const portfolio = "https://kathervera.com";
const learn = "https://learn.vibecodingph.com";

export const PORTFOLIO_RESOURCES = {
  discovery: { label: "Book a discovery call", url: "https://www.scalewithsystem.com/appointment", use: "Ready to discuss a scoped client build, CRM or automation implementation" },
  consultancy: { label: "Discuss consulting or a project", url: portfolio + "/#contact", use: "Systems audits, architecture, automation strategy, consulting or direct contact with Kat" },
  team_training: { label: "Request a team training or workshop quote", url: learn + "/reserve/?offer=team-lgu-school", use: "On-site or online training, hands-on workshops and facilitation for teams, schools and LGUs" },
  speaking: { label: "Ask Kat about speaking or facilitation", url: "mailto:kat.hervera@gmail.com?subject=Speaking%20or%20facilitation%20inquiry", use: "In-person speaking, panels, facilitated sessions or event invitations" },
  free_academy: { label: "Start the free VibeCodingPH training", url: learn + "/", use: "Beginners, VAs and freelancers exploring AI or looking for free training" },
  programs: { label: "Browse VibeCodingPH programs", url: learn + "/courses/", use: "Compare free and paid programs or check which options are open" },
  ai_builder: { label: "View AI Builder Track reservations", url: learn + "/reserve/?offer=ai-builder-track", use: "Program reservation for VAs and freelancers who want to design, build and ship AI apps" },
  funnel_program: { label: "View the paid Funnels, Payments and Automation course", url: learn + "/courses/#path-funnels", use: "Paid, hands-on course for building and testing a funnel from inquiry to payment" },
  portfolio_program: { label: "View the paid Build a Portfolio course", url: learn + "/courses/#portfolio-proof", use: "Paid self-paced program for creating a portfolio that demonstrates real work" },
  systems: { label: "See HubSpot and GoHighLevel systems work", url: portfolio + "/#systems-operations", use: "CRM architecture, lifecycle automation, Shopify/Brevo and operations leadership" },
  debt_aid: { label: "See the Debt Aid HubSpot case study", url: portfolio + "/#debt-aid-case", use: "Lead capture, conversion optimization and HubSpot reporting" },
  shopify_case: { label: "See the Father and Son PH Shopify case study", url: portfolio + "/#father-and-son-case", use: "Ecommerce storefronts, product funnels and conversion testing" },
  bluereplies: { label: "See the BlueReplies case study", url: portfolio + "/#bluereplies", use: "Client acquisition, iMessage outreach, nurturing and sales follow-up" },
  blueprojects: { label: "See the BlueProjects case study", url: portfolio + "/#blueprojects", use: "Delivery handoffs, onboarding, project management and client communications" },
  education: { label: "See Kat’s speaking and STEM work", url: portfolio + "/#advocacy", use: "Public speaking, hands-on robotics and education evidence" },
  portfolio: { label: "Explore Kat’s selected work", url: portfolio + "/#work", use: "General project browsing when there is no closer matching case study" },
  shopify: { label: "Explore Shopify", url: "https://shopify.pxf.io/DWabx5", use: "Affiliate link for people looking to start or move to a Shopify store", affiliate: true },
  make: { label: "Explore Make", url: "https://www.make.com/en/register?pc=vibecodingph", use: "Partner link for connecting apps and building no-code workflows", affiliate: true },
  hostinger: { label: "Explore Hostinger", url: "https://www.hostinger.com/ph?REFERRALCODE=E4PKATHERAHJ", use: "Referral link for domain and hosting needs or self-hosting n8n", affiliate: true },
  emergent: { label: "Explore Emergent", url: "https://get.emergent.sh/uj5dtu2w8w2g", use: "Affiliate link when someone specifically wants an AI app builder or a quick prototype", affiliate: true },
  railway: { label: "Explore Railway", url: "https://railway.com?referralCode=apps", use: "Referral link for hosting web apps and backend services", affiliate: true },
};

export const RESOURCE_GUIDE = Object.entries(PORTFOLIO_RESOURCES)
  .map(([id, resource]) => `- ${id}: ${resource.use}`)
  .join("\n");
