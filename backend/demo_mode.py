"""App Review demo mode: who may see demo venues.

A demo venue (Venue.is_demo) exists so App Review can book end to end without
paying. In production only demo accounts (User.is_demo) see it; everyone else,
signed in or not, never does. Its bookings never touch Stripe
(payments.DEMO_PREFIX). Set up with scripts/demo_mode.py.

Off production (staging, local) nothing is hidden: every venue and deal shows
to everyone, so testers see what's been added without flagging their accounts.
"""
import os
from typing import Optional

from sqlalchemy.orm import Query, Session

from environment import APP_ENV, is_production_database
from models import User, Venue

# Only production keeps demo venues to demo accounts. The database check backs
# up APP_ENV: a backend on the production database hides them whatever it says.
HIDE_DEMO_VENUES = APP_ENV == "production" or is_production_database(os.environ.get("DATABASE_URL", ""))


def viewer_is_demo(db: Session, user: Optional[dict]) -> bool:
    if not user:
        return False
    return bool(db.query(User.is_demo).filter(User.id == user["sub"]).scalar())


def can_see_demo_venues(db: Session, user: Optional[dict]) -> bool:
    return not HIDE_DEMO_VENUES or viewer_is_demo(db, user)


def hide_demo_venues(q: Query, db: Session, user: Optional[dict]) -> Query:
    """Filter a query that already joins Venue: in production, drop demo
    venues unless the viewer is a demo account. Elsewhere, show them all."""
    if can_see_demo_venues(db, user):
        return q
    return q.filter(Venue.is_demo == False)  # noqa: E712
