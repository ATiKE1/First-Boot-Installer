import eel
from backend import app_manager, installer
from backend.app_manager import set_program_status

@eel.expose
def add_program(name, source, args, priority):
    app_manager.add_program(name, source, args, priority)

@eel.expose
def remove_program(name):
    app_manager.remove_program(name)

@eel.expose
def edit_program(old_name, new_name, source, args, priority):
    app_manager.edit_program(old_name, new_name, source, args, priority)

@eel.expose
def get_programs():
    return app_manager.load_programs()

@eel.expose
def run_installer():
    installer.run_installer()

@eel.expose
def update_app_status(name, status):
    set_program_status(name, status)

@eel.expose
def reset_all_statuses():
    app_manager.reset_all_statuses()

eel.init('web')
eel.start('index.html')