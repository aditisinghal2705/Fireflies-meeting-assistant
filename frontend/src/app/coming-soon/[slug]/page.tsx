import Link from "next/link";
import Icon from "@/components/Icon";

const INFO: Record<string, { title: string; icon: string; blurb: string }> = {
  soundbites: { title: "Soundbites", icon: "bookmark", blurb: "Clip and share the best moments from your meetings." },
  analytics: { title: "Analytics", icon: "chart", blurb: "Talk-time, sentiment and topic trends across your team." },
  integrations: { title: "Integrations", icon: "plug", blurb: "Connect Zoom, Google Meet, Teams, Slack, Salesforce and your calendar." },
  team: { title: "Team & sharing", icon: "users", blurb: "Invite teammates, share meetings and collaborate on notes." },
};

export default function ComingSoon({ params }: { params: { slug: string } }) {
  const i = INFO[params.slug] ?? { title: "This feature", icon: "sparkles", blurb: "We’re still building this part of the app." };
  return (
    <div className="coming">
      <div className="ico"><Icon name={i.icon} size={28} /></div>
      <h1>{i.title} is coming soon</h1>
      <p>{i.blurb} It’s a placeholder in this demo.</p>
      <Link href="/" className="btn primary">Back to meetings</Link>
    </div>
  );
}
