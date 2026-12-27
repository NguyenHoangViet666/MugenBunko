import { useState } from 'react';
import { Link } from 'react-router';
import { paths } from '../../app/paths';
import { parseText } from '../../../shared/forum';

export function PostText({ source }: { source: string }) {
    return <>{parseText(source).map((part, index) => {
        switch (part.kind) {
            case 'spoiler': return <Spoiler key={index} source={part.text} />;
            case 'bold': return <strong key={index}><PostText source={part.text} /></strong>;
            case 'italic': return <em key={index}><PostText source={part.text} /></em>;
            case 'hashtag': return <Link key={index} to={paths.forumSearch(part.text)}>{part.text}</Link>;
            case 'link': return <a key={index} href={part.url} target="_blank" rel="noopener noreferrer nofollow">{part.text}</a>;
            default: return part.text;
        }
    })}</>;
}

function Spoiler({ source }: { source: string }) {
    const [open, setOpen] = useState(false);
    if (open) return <span className="spoiler is-open"><PostText source={source} /></span>;
    return <button type="button" className="spoiler" onClick={() => setOpen(true)}>Hiện phần spoil</button>;
}
