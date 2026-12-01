# -*- coding: utf-8 -*-
import json
import time
import blue
import uthread
import evejs_mod_menu as mods
from carbonui import uiconst
from carbonui.control.window import Window
from carbonui.control.button import Button
from carbonui.primitives.container import Container
from eve.client.script.ui.control.eveLabel import EveLabelMedium
from xml.sax.saxutils import escape
try:
    from carbonui.control.scrollContainer import ScrollContainer
except ImportError:
    ScrollContainer = None

_allowed = False
_alive = True


def snapshot(view='index'):
    return json.loads(sm.RemoteSvc('slash').SlashCmd('/nullsecindexsnapshot ' + view))


def safe_text(value):
    return escape(unicode(value))


class NullsecUpgradesWindow(Window):
    # New ID intentionally resets the old saved narrow window size once.
    default_windowID = 'NullsecUpgradesWindowV2'
    default_caption = 'Nullsec Upgrades'
    default_width = 720
    default_height = 650
    default_minSize = (460, 320)
    default_scope = uiconst.SCOPE_INGAME

    def ApplyAttributes(self, attributes):
        Window.ApplyAttributes(self, attributes)
        self.character = session.charid
        self.generation = 0
        self.current_tab = None
        self.panel = Container(parent=self.content, align=uiconst.TOALL)
        self.show_index()

    def valid(self, generation):
        return (_alive and _allowed and not self.destroyed and generation == self.generation and
                self.character == session.charid)

    def select(self, tab):
        self.generation += 1
        self.current_tab = tab
        self.panel.Flush()
        return self.generation

    def show_index(self, *args):
        generation = self.select('index')
        self.status = EveLabelMedium(parent=self.panel, align=uiconst.TOTOP, text='Waiting for server...')
        uthread.new(self.refresh_index, generation)

    def refresh_index(self, generation):
        # Existing once-per-second index refresh, only while this tab is selected.
        while self.valid(generation):
            system = session.solarsystemid2
            try:
                d = snapshot('index')
                if not self.valid(generation):
                    return
                if not d.get('authorized'):
                    self.Close()
                    return
                if system != session.solarsystemid2:
                    self.status.text = 'Unavailable in this system.'
                else:
                    lines = []
                    for title, row, units in [('Industrial', d, 'm3'), ('Military', d.get('military', {}), 'kills')]:
                        lines.append(title + ' index')
                        if not row.get('available') or row.get('id') != system:
                            lines.append('Unavailable in this system.')
                        else:
                            lines.append('Native progression and decay<br>Gain multiplier: %.2fx<br>Current index: %.4f levels' % (row['multiplier'],row['current']/100.0))
                    self.status.text = '<br>'.join(lines)
            except Exception:
                if self.valid(generation):
                    self.status.text = 'Unavailable'
            if self.valid(generation):
                blue.pyos.synchro.SleepWallclock(1000)

def open_window():
    if _allowed and _alive:
        NullsecUpgradesWindow.Open()


def available():
    return _allowed and _alive


registration = mods.register('nullsec-upgrades', {'en':'Nullsec Upgrades'}, open_window, api_version=1, is_available=available)


def authorize():
    global _allowed
    try:
        _allowed = _alive and bool(snapshot('menu').get('authorized'))
    except Exception:
        _allowed = False
    if _alive and _allowed:
        registration.update({'en':'Nullsec Upgrades'}, open_window, is_available=available)


uthread.new(authorize)


def cleanup():
    global _alive, _allowed
    _alive = False
    _allowed = False
    registration.close()
    NullsecUpgradesWindow.CloseIfOpen()
